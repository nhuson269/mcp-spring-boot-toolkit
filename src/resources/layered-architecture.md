# Spring Boot Layered Architecture

## Overview

```
┌─────────────────────────────────────────────┐
│              Client (Browser/App)            │
└─────────────────────┬───────────────────────┘
                      │ HTTP Request
┌─────────────────────▼───────────────────────┐
│           Controller Layer                    │
│   - Request validation & parsing             │
│   - HTTP status codes                        │
│   - Response mapping                         │
└─────────────────────┬───────────────────────┘
                      │ DTO
┌─────────────────────▼───────────────────────┐
│            Service Layer                      │
│   - Business logic                           │
│   - Transaction management                   │
│   - Orchestration                            │
└─────────────────────┬───────────────────────┘
                      │ Entity
┌─────────────────────▼───────────────────────┐
│          Repository Layer                     │
│   - Data access                              │
│   - Query execution                          │
│   - Persistence operations                   │
└─────────────────────┬───────────────────────┘
                      │ SQL/JPQL
┌─────────────────────▼───────────────────────┐
│              Database                         │
└─────────────────────────────────────────────┘
```

## Layer Responsibilities

### Controller Layer
The controller is the entry point for HTTP requests. It should be **thin** and contain no business logic.

```java
@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
@Tag(name = "Users", description = "User management APIs")
public class UserController {

    private final UserService userService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create a new user")
    public UserResponse create(@Valid @RequestBody CreateUserRequest request) {
        return userService.create(request);
    }
}
```

**Rules:**
- No business logic
- No direct repository access
- No entity references (only DTOs)
- Handle HTTP concerns only
- Delegate everything to service layer

### Service Layer
The service layer contains business logic and manages transactions.

```java
public interface UserService {
    UserResponse create(CreateUserRequest request);
    UserResponse findById(Long id);
    Page<UserResponse> findAll(Pageable pageable);
    UserResponse update(Long id, UpdateUserRequest request);
    void delete(Long id);
}

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final ApplicationEventPublisher eventPublisher;

    @Override
    @Transactional
    public UserResponse create(CreateUserRequest request) {
        // Business validation
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new ConflictException("User with email already exists");
        }

        // Entity creation
        User user = userMapper.toEntity(request);
        User saved = userRepository.save(user);

        // Domain event
        eventPublisher.publishEvent(new UserCreatedEvent(saved.getId()));

        return userMapper.toResponse(saved);
    }
}
```

**Rules:**
- Contains all business logic and validation
- Manages transaction boundaries with `@Transactional`
- Uses interfaces for testability
- Publishes domain events when state changes
- Never exposes entities outside this layer

### Repository Layer
The repository handles all data access operations.

```java
@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    @Query("SELECT u FROM User u WHERE u.active = true AND " +
           "(LOWER(u.name) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "LOWER(u.email) LIKE LOWER(CONCAT('%', :keyword, '%')))")
    Page<User> search(@Param("keyword") String keyword, Pageable pageable);

    @Modifying
    @Query("UPDATE User u SET u.active = false WHERE u.lastLogin < :date")
    int deactivateInactiveUsers(@Param("date") LocalDateTime date);
}
```

**Rules:**
- Only data access logic
- Use Spring Data derived queries when possible
- Custom JPQL/native queries for complex operations
- No business logic in queries

## DTO Pattern

### Why DTOs?
- Decouple API contract from database schema
- Control what data is exposed
- Different shapes for create/update/response
- Validation annotations on request DTOs

```java
// Request DTO — what the client sends
@Data @Builder
public class CreateUserRequest {
    @NotBlank @Size(max = 100)
    private String name;
    @Email @NotBlank
    private String email;
    @NotBlank @Size(min = 8)
    private String password;
}

// Response DTO — what the client receives
@Data @Builder
public class UserResponse {
    private Long id;
    private String name;
    private String email;
    private LocalDateTime createdAt;
    // Note: password is NEVER in response
}
```

## Mapper Pattern (MapStruct)

```java
@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public interface UserMapper {

    UserResponse toResponse(User entity);

    List<UserResponse> toResponseList(List<User> entities);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    User toEntity(CreateUserRequest request);

    @BeanMapping(nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE)
    void updateEntity(UpdateUserRequest request, @MappingTarget User entity);
}
```

## Transaction Management

### Best Practices
```java
@Service
@Transactional(readOnly = true) // Default: read-only for all methods
public class OrderServiceImpl implements OrderService {

    @Override
    @Transactional // Override: write transaction for this method
    public OrderResponse placeOrder(CreateOrderRequest request) {
        // Multiple DB operations in single transaction
        Order order = createOrder(request);
        deductInventory(order.getItems());
        sendNotification(order);
        return orderMapper.toResponse(order);
    }

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void logOrderEvent(Long orderId, String event) {
        // Independent transaction — commits even if parent rolls back
    }
}
```

### Rules
- Class-level `@Transactional(readOnly = true)` for performance
- Method-level `@Transactional` for write operations
- Never call `@Transactional` methods from the same class (proxy issue)
- Keep transactions short — no external API calls inside transactions

## Error Handling Flow

```
Controller → Service throws BusinessException
     ↓
@ControllerAdvice catches exception
     ↓
Maps to appropriate HTTP status + ErrorResponse DTO
     ↓
Returns structured JSON error to client
```

```java
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ResourceNotFoundException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public ErrorResponse handleNotFound(ResourceNotFoundException ex) {
        return ErrorResponse.of(404, ex.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ErrorResponse handleValidation(MethodArgumentNotValidException ex) {
        Map<String, String> errors = ex.getBindingResult()
            .getFieldErrors().stream()
            .collect(Collectors.toMap(
                FieldError::getField,
                FieldError::getDefaultMessage
            ));
        return ErrorResponse.of(400, "Validation failed", errors);
    }
}
```

## Testing Each Layer

| Layer | Test Type | Annotation | Scope |
|-------|-----------|-----------|-------|
| Controller | Slice test | `@WebMvcTest` | HTTP handling only |
| Service | Unit test | `@ExtendWith(MockitoExtension.class)` | Business logic |
| Repository | Slice test | `@DataJpaTest` | Query correctness |
| Integration | Full test | `@SpringBootTest` | End-to-end flow |

```java
// Controller test
@WebMvcTest(UserController.class)
class UserControllerTest {
    @Autowired MockMvc mockMvc;
    @MockBean UserService userService;

    @Test
    void create_shouldReturn201() throws Exception {
        // given, when, then...
    }
}

// Service test
@ExtendWith(MockitoExtension.class)
class UserServiceImplTest {
    @Mock UserRepository userRepository;
    @Mock UserMapper userMapper;
    @InjectMocks UserServiceImpl userService;

    @Test
    void create_shouldThrow_whenEmailExists() { ... }
}
```
