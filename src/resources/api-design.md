# Spring Boot RESTful API Design Guide

## URL Design

### Conventions
| Pattern | Example | Description |
|---------|---------|-------------|
| Collection | `GET /api/v1/users` | List resources |
| Single resource | `GET /api/v1/users/{id}` | Get one resource |
| Sub-resource | `GET /api/v1/users/{id}/orders` | Nested relationship |
| Action | `POST /api/v1/users/{id}/activate` | Non-CRUD actions |
| Search | `GET /api/v1/users/search?q=john` | Search endpoint |

### Rules
- Use nouns (plural) for resources: `/users`, `/products`, `/orders`
- Use kebab-case for multi-word: `/order-items`, `/payment-methods`
- Never use verbs in URLs (except for actions): ~~`/getUsers`~~, ~~`/createUser`~~
- Nest only one level deep: `/users/{id}/orders` — not `/users/{id}/orders/{orderId}/items`
- Version your API: `/api/v1/`, `/api/v2/`

## HTTP Methods & Status Codes

### Methods
| Method | Usage | Idempotent | Body |
|--------|-------|------------|------|
| GET | Retrieve resource(s) | Yes | No |
| POST | Create new resource | No | Yes |
| PUT | Full update (replace) | Yes | Yes |
| PATCH | Partial update | No | Yes |
| DELETE | Remove resource | Yes | No |

### Status Codes
| Code | When to Use |
|------|------------|
| 200 | Successful GET, PUT, PATCH |
| 201 | Successful POST (resource created) |
| 204 | Successful DELETE (no content) |
| 400 | Invalid request body/params |
| 401 | Not authenticated |
| 403 | Authenticated but not authorized |
| 404 | Resource not found |
| 409 | Conflict (duplicate resource) |
| 422 | Validation error |
| 429 | Rate limit exceeded |
| 500 | Unexpected server error |

## Pagination

### Request Parameters
```
GET /api/v1/products?page=0&size=20&sort=name,asc&sort=price,desc
```

### Response Format
```json
{
  "content": [...],
  "page": {
    "number": 0,
    "size": 20,
    "totalElements": 150,
    "totalPages": 8
  }
}
```

### Implementation
```java
@GetMapping
public ResponseEntity<PageResponse<ProductResponse>> getAll(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size,
        @RequestParam(defaultValue = "id,asc") String[] sort) {

    Pageable pageable = PageRequest.of(page, size, parseSort(sort));
    Page<ProductResponse> result = productService.findAll(pageable);

    return ResponseEntity.ok()
        .header("X-Total-Count", String.valueOf(result.getTotalElements()))
        .body(PageResponse.of(result));
}
```

## Filtering & Search

### Query Parameters for Filtering
```
GET /api/v1/products?category=electronics&minPrice=100&maxPrice=500&inStock=true
```

### Implementation with Specification
```java
@GetMapping
public Page<ProductResponse> filter(
        @RequestParam(required = false) String category,
        @RequestParam(required = false) BigDecimal minPrice,
        @RequestParam(required = false) BigDecimal maxPrice,
        @RequestParam(required = false) Boolean inStock,
        Pageable pageable) {

    Specification<Product> spec = Specification.where(null);
    if (category != null) spec = spec.and(ProductSpec.hasCategory(category));
    if (minPrice != null) spec = spec.and(ProductSpec.priceGreaterThan(minPrice));
    if (maxPrice != null) spec = spec.and(ProductSpec.priceLessThan(maxPrice));
    if (inStock != null) spec = spec.and(ProductSpec.isInStock(inStock));

    return productRepository.findAll(spec, pageable).map(mapper::toResponse);
}
```

## Error Response Format

### Standard Error Body
```json
{
  "timestamp": "2024-01-15T10:30:00Z",
  "status": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "path": "/api/v1/users",
  "details": {
    "email": "must be a valid email address",
    "name": "must not be blank"
  }
}
```

### Implementation
```java
@Data @Builder
public class ApiError {
    private LocalDateTime timestamp;
    private int status;
    private String error;
    private String message;
    private String path;
    private Map<String, String> details;

    public static ApiError of(int status, String message) {
        return ApiError.builder()
            .timestamp(LocalDateTime.now())
            .status(status)
            .error(HttpStatus.valueOf(status).getReasonPhrase())
            .message(message)
            .build();
    }
}
```

## API Versioning

### URL Path Versioning (Recommended)
```java
@RestController
@RequestMapping("/api/v1/users")
public class UserControllerV1 { }

@RestController
@RequestMapping("/api/v2/users")
public class UserControllerV2 { }
```

### Header Versioning
```java
@GetMapping(headers = "X-API-Version=2")
public UserResponseV2 getUserV2(@PathVariable Long id) { }
```

## Request/Response Examples

### Create Resource
```http
POST /api/v1/products
Content-Type: application/json

{
  "name": "MacBook Pro",
  "price": 2499.99,
  "category": "electronics",
  "description": "Apple laptop",
  "stock": 50
}

---
HTTP/1.1 201 Created
Location: /api/v1/products/42

{
  "id": 42,
  "name": "MacBook Pro",
  "price": 2499.99,
  "category": "electronics",
  "createdAt": "2024-01-15T10:30:00Z"
}
```

### Partial Update
```http
PATCH /api/v1/products/42
Content-Type: application/json

{
  "price": 2299.99,
  "stock": 45
}

---
HTTP/1.1 200 OK

{
  "id": 42,
  "name": "MacBook Pro",
  "price": 2299.99,
  "stock": 45,
  "updatedAt": "2024-01-15T11:00:00Z"
}
```

## HATEOAS (Optional)

```java
@GetMapping("/{id}")
public EntityModel<UserResponse> getById(@PathVariable Long id) {
    UserResponse user = userService.findById(id);
    return EntityModel.of(user,
        linkTo(methodOn(UserController.class).getById(id)).withSelfRel(),
        linkTo(methodOn(UserController.class).getAll(Pageable.unpaged())).withRel("users"),
        linkTo(methodOn(OrderController.class).getByUser(id)).withRel("orders")
    );
}
```

## API Documentation (SpringDoc/OpenAPI)

```java
@Operation(
    summary = "Create a new product",
    description = "Creates a product and returns the created resource",
    responses = {
        @ApiResponse(responseCode = "201", description = "Product created"),
        @ApiResponse(responseCode = "400", description = "Invalid input"),
        @ApiResponse(responseCode = "409", description = "Product already exists")
    }
)
@PostMapping
public ResponseEntity<ProductResponse> create(
        @io.swagger.v3.oas.annotations.parameters.RequestBody(
            description = "Product to create",
            required = true
        )
        @Valid @RequestBody CreateProductRequest request) {
    // ...
}
```

## Best Practices Summary

1. **Consistency** — same patterns across all endpoints
2. **Stateless** — no server-side session, use JWT
3. **Idempotency** — PUT and DELETE are safe to retry
4. **Pagination** — always paginate list endpoints
5. **Validation** — validate early, fail fast
6. **Documentation** — every endpoint has OpenAPI docs
7. **Versioning** — plan for breaking changes from day one
8. **Rate Limiting** — protect against abuse
9. **Caching** — use ETags and Cache-Control headers
10. **Compression** — enable GZIP for response bodies
