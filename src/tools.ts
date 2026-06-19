import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

export function registerTools(server: McpServer) {
  // ─── Tool: Generate Entity ──────────────────────────────────────────────
  server.tool(
    "generate_entity",
    "Generate a JPA Entity class with Lombok annotations, audit fields, and proper mappings",
    {
      className: z.string().describe("Entity class name in PascalCase, e.g. 'Product'"),
      tableName: z.string().optional().describe("Database table name. Defaults to snake_case of className"),
      packageName: z.string().default("com.example.demo").describe("Base package name"),
      fields: z
        .array(
          z.object({
            name: z.string().describe("Field name in camelCase"),
            type: z.string().describe("Java type, e.g. 'String', 'Long', 'LocalDateTime'"),
            nullable: z.boolean().default(true).describe("Whether the field is nullable"),
            unique: z.boolean().default(false).describe("Whether the field has unique constraint"),
            columnName: z.string().optional().describe("Custom column name"),
          })
        )
        .describe("Entity fields"),
      withAudit: z.boolean().default(true).describe("Include createdAt/updatedAt audit fields"),
      withSoftDelete: z.boolean().default(false).describe("Include soft delete (deleted flag)"),
    },
    async ({ className, tableName, packageName, fields, withAudit, withSoftDelete }) => {
      const table = tableName || toSnakeCase(className) + "s";
      const code = buildEntity(className, table, packageName, fields, withAudit, withSoftDelete);
      return {
        content: [
          {
            type: "text",
            text: `// File: src/main/java/${packageName.replace(/\./g, "/")}/${className}.java\n\n${code}`,
          },
        ],
      };
    }
  );

  // ─── Tool: Generate REST Controller ─────────────────────────────────────
  server.tool(
    "generate_controller",
    "Generate a Spring Boot REST Controller with CRUD endpoints and proper exception handling",
    {
      entityName: z.string().describe("Entity name in PascalCase, e.g. 'Product'"),
      packageName: z.string().default("com.example.demo").describe("Base package name"),
      basePath: z.string().default("/api").describe("API base path"),
      endpoints: z
        .array(z.enum(["getAll", "getById", "create", "update", "delete", "search"]))
        .default(["getAll", "getById", "create", "update", "delete"])
        .describe("CRUD endpoints to generate"),
      withPagination: z.boolean().default(true).describe("Use pagination for list endpoints"),
      withValidation: z.boolean().default(true).describe("Include @Valid annotations"),
    },
    async ({ entityName, packageName, basePath, endpoints, withPagination, withValidation }) => {
      const code = buildController(entityName, packageName, basePath, endpoints, withPagination, withValidation);
      return {
        content: [
          {
            type: "text",
            text: `// File: src/main/java/${packageName.replace(/\./g, "/")}/controller/${entityName}Controller.java\n\n${code}`,
          },
        ],
      };
    }
  );

  // ─── Tool: Generate Service ─────────────────────────────────────────────
  server.tool(
    "generate_service",
    "Generate a Spring Boot Service with interface and implementation following best practices",
    {
      entityName: z.string().describe("Entity name in PascalCase, e.g. 'Product'"),
      packageName: z.string().default("com.example.demo").describe("Base package name"),
      methods: z
        .array(
          z.object({
            name: z.string().describe("Method name"),
            returnType: z.string().describe("Return type"),
            params: z.array(z.object({ name: z.string(), type: z.string() })).default([]),
            description: z.string().optional(),
          })
        )
        .default([])
        .describe("Additional custom methods beyond CRUD"),
      withTransaction: z.boolean().default(true).describe("Include @Transactional annotations"),
      withCaching: z.boolean().default(false).describe("Include @Cacheable annotations"),
    },
    async ({ entityName, packageName, methods, withTransaction, withCaching }) => {
      const interfaceCode = buildServiceInterface(entityName, packageName, methods);
      const implCode = buildServiceImpl(entityName, packageName, methods, withTransaction, withCaching);
      return {
        content: [
          {
            type: "text",
            text: `// File: src/main/java/${packageName.replace(/\./g, "/")}/service/${entityName}Service.java\n\n${interfaceCode}\n\n// ─────────────────────────────────────────────────────────────────────────────\n// File: src/main/java/${packageName.replace(/\./g, "/")}/service/impl/${entityName}ServiceImpl.java\n\n${implCode}`,
          },
        ],
      };
    }
  );

  // ─── Tool: Generate DTO ─────────────────────────────────────────────────
  server.tool(
    "generate_dto",
    "Generate Request/Response DTOs with validation annotations and MapStruct mapper",
    {
      entityName: z.string().describe("Entity name in PascalCase"),
      packageName: z.string().default("com.example.demo").describe("Base package name"),
      fields: z
        .array(
          z.object({
            name: z.string(),
            type: z.string(),
            validation: z
              .array(z.enum(["NotNull", "NotBlank", "Size", "Email", "Min", "Max", "Pattern"]))
              .default([]),
            validationParams: z.string().optional().describe("Validation params, e.g. 'min = 1, max = 100'"),
          })
        )
        .describe("DTO fields with validations"),
      withMapper: z.boolean().default(true).describe("Generate MapStruct mapper interface"),
    },
    async ({ entityName, packageName, fields, withMapper }) => {
      const requestDto = buildRequestDto(entityName, packageName, fields);
      const responseDto = buildResponseDto(entityName, packageName, fields);
      const mapper = withMapper ? buildMapper(entityName, packageName) : "";

      let result = `// File: src/main/java/${packageName.replace(/\./g, "/")}/dto/${entityName}Request.java\n\n${requestDto}`;
      result += `\n\n// ─────────────────────────────────────────────────────────────────────────────\n// File: src/main/java/${packageName.replace(/\./g, "/")}/dto/${entityName}Response.java\n\n${responseDto}`;
      if (mapper) {
        result += `\n\n// ─────────────────────────────────────────────────────────────────────────────\n// File: src/main/java/${packageName.replace(/\./g, "/")}/mapper/${entityName}Mapper.java\n\n${mapper}`;
      }

      return { content: [{ type: "text", text: result }] };
    }
  );

  // ─── Tool: Generate Repository ──────────────────────────────────────────
  server.tool(
    "generate_repository",
    "Generate a Spring Data JPA Repository with custom query methods",
    {
      entityName: z.string().describe("Entity name in PascalCase"),
      packageName: z.string().default("com.example.demo").describe("Base package name"),
      idType: z.string().default("Long").describe("ID field type"),
      customQueries: z
        .array(
          z.object({
            methodName: z.string().describe("Method name following Spring Data naming conventions"),
            returnType: z.string().default("List").describe("Return type: List, Optional, Page"),
            nativeQuery: z.string().optional().describe("Custom @Query JPQL/SQL"),
          })
        )
        .default([])
        .describe("Custom query methods"),
      withSpecification: z.boolean().default(false).describe("Extend JpaSpecificationExecutor for dynamic queries"),
    },
    async ({ entityName, packageName, idType, customQueries, withSpecification }) => {
      const code = buildRepository(entityName, packageName, idType, customQueries, withSpecification);
      return {
        content: [
          {
            type: "text",
            text: `// File: src/main/java/${packageName.replace(/\./g, "/")}/repository/${entityName}Repository.java\n\n${code}`,
          },
        ],
      };
    }
  );

  // ─── Tool: Generate Exception Handler ───────────────────────────────────
  server.tool(
    "generate_exception_handler",
    "Generate global exception handler with @ControllerAdvice and custom exceptions",
    {
      packageName: z.string().default("com.example.demo").describe("Base package name"),
      exceptions: z
        .array(
          z.object({
            name: z.string().describe("Exception class name, e.g. 'ResourceNotFoundException'"),
            httpStatus: z.string().default("INTERNAL_SERVER_ERROR").describe("HTTP status code"),
            message: z.string().default("An error occurred").describe("Default error message"),
          })
        )
        .default([
          { name: "ResourceNotFoundException", httpStatus: "NOT_FOUND", message: "Resource not found" },
          { name: "BadRequestException", httpStatus: "BAD_REQUEST", message: "Invalid request" },
          { name: "ConflictException", httpStatus: "CONFLICT", message: "Resource already exists" },
        ])
        .describe("Custom exception classes to generate"),
    },
    async ({ packageName, exceptions }) => {
      const handler = buildGlobalExceptionHandler(packageName, exceptions);
      const exceptionClasses = exceptions
        .map((e) => buildCustomException(packageName, e.name, e.message))
        .join("\n\n// ─────────────────────────────────────────────────────────────────────────────\n\n");

      return {
        content: [
          {
            type: "text",
            text: `// File: src/main/java/${packageName.replace(/\./g, "/")}/exception/GlobalExceptionHandler.java\n\n${handler}\n\n// ─────────────────────────────────────────────────────────────────────────────\n\n${exceptionClasses}`,
          },
        ],
      };
    }
  );

  // ─── Tool: Generate Application Properties ──────────────────────────────
  server.tool(
    "generate_application_properties",
    "Generate application.yml configuration for Spring Boot with common settings",
    {
      database: z
        .enum(["postgresql", "mysql", "h2", "mongodb"])
        .default("postgresql")
        .describe("Database type"),
      features: z
        .array(z.enum(["security", "actuator", "swagger", "redis", "kafka", "mail", "logging"]))
        .default(["actuator", "swagger", "logging"])
        .describe("Features to configure"),
      profiles: z
        .array(z.string())
        .default(["dev", "prod"])
        .describe("Spring profiles to generate"),
    },
    async ({ database, features, profiles }) => {
      const configs = profiles.map((profile) => ({
        profile,
        content: buildApplicationYml(database, features, profile),
      }));

      const text = configs
        .map((c) => `# File: src/main/resources/application-${c.profile}.yml\n\n${c.content}`)
        .join("\n\n# ═══════════════════════════════════════════════════════════════════════════════\n\n");

      const baseConfig = buildBaseApplicationYml(database, profiles);

      return {
        content: [
          {
            type: "text",
            text: `# File: src/main/resources/application.yml\n\n${baseConfig}\n\n# ═══════════════════════════════════════════════════════════════════════════════\n\n${text}`,
          },
        ],
      };
    }
  );

  // ─── Tool: Analyze Dependencies ─────────────────────────────────────────
  server.tool(
    "analyze_pom",
    "Analyze pom.xml for dependency issues, version conflicts, and suggest improvements",
    {
      pomContent: z.string().describe("Content of pom.xml as string"),
    },
    async ({ pomContent }) => {
      const analysis = analyzePomDependencies(pomContent);
      return { content: [{ type: "text", text: analysis }] };
    }
  );
}

// ─── Helper Functions ───────────────────────────────────────────────────────

function toSnakeCase(str: string): string {
  return str.replace(/([A-Z])/g, "_$1").toLowerCase().replace(/^_/, "");
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function uncapitalize(s: string): string {
  return s.charAt(0).toLowerCase() + s.slice(1);
}

function buildEntity(
  className: string,
  tableName: string,
  packageName: string,
  fields: { name: string; type: string; nullable: boolean; unique: boolean; columnName?: string }[],
  withAudit: boolean,
  withSoftDelete: boolean
): string {
  const imports = [
    `package ${packageName}.entity;`,
    "",
    "import jakarta.persistence.*;",
    "import lombok.*;",
  ];

  if (withAudit) {
    imports.push("import org.springframework.data.annotation.CreatedDate;");
    imports.push("import org.springframework.data.annotation.LastModifiedDate;");
    imports.push("import org.springframework.data.jpa.domain.support.AuditingEntityListener;");
    imports.push("import java.time.LocalDateTime;");
  }

  if (fields.some((f) => f.type.includes("BigDecimal"))) {
    imports.push("import java.math.BigDecimal;");
  }
  if (fields.some((f) => f.type.includes("LocalDate"))) {
    imports.push("import java.time.LocalDate;");
  }

  const annotations = [
    "@Entity",
    `@Table(name = "${tableName}")`,
    "@Getter",
    "@Setter",
    "@NoArgsConstructor",
    "@AllArgsConstructor",
    "@Builder",
  ];
  if (withAudit) annotations.push("@EntityListeners(AuditingEntityListener.class)");

  const fieldLines = fields.map((f) => {
    const anns: string[] = [];
    const colParams: string[] = [];
    if (f.columnName) colParams.push(`name = "${f.columnName}"`);
    if (!f.nullable) colParams.push("nullable = false");
    if (f.unique) colParams.push("unique = true");
    if (colParams.length > 0) anns.push(`    @Column(${colParams.join(", ")})`);
    return `${anns.length > 0 ? anns.join("\n") + "\n" : ""}    private ${f.type} ${f.name};`;
  });

  const auditFields = withAudit
    ? `
    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;`
    : "";

  const softDeleteField = withSoftDelete
    ? `
    @Column(name = "deleted", nullable = false)
    @Builder.Default
    private Boolean deleted = false;`
    : "";

  return `${imports.join("\n")}

${annotations.join("\n")}
public class ${className} {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

${fieldLines.join("\n\n")}
${auditFields}${softDeleteField}
}
`;
}

function buildController(
  entityName: string,
  packageName: string,
  basePath: string,
  endpoints: string[],
  withPagination: boolean,
  withValidation: boolean
): string {
  const varName = uncapitalize(entityName);
  const path = `${basePath}/${toSnakeCase(entityName)}s`;

  const methods: string[] = [];

  if (endpoints.includes("getAll")) {
    if (withPagination) {
      methods.push(`    @GetMapping
    public ResponseEntity<Page<${entityName}Response>> getAll(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "id") String sortBy) {
        Pageable pageable = PageRequest.of(page, size, Sort.by(sortBy));
        return ResponseEntity.ok(${varName}Service.findAll(pageable));
    }`);
    } else {
      methods.push(`    @GetMapping
    public ResponseEntity<List<${entityName}Response>> getAll() {
        return ResponseEntity.ok(${varName}Service.findAll());
    }`);
    }
  }

  if (endpoints.includes("getById")) {
    methods.push(`    @GetMapping("/{id}")
    public ResponseEntity<${entityName}Response> getById(@PathVariable Long id) {
        return ResponseEntity.ok(${varName}Service.findById(id));
    }`);
  }

  if (endpoints.includes("create")) {
    methods.push(`    @PostMapping
    public ResponseEntity<${entityName}Response> create(${withValidation ? "@Valid " : ""}@RequestBody ${entityName}Request request) {
        ${entityName}Response created = ${varName}Service.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }`);
  }

  if (endpoints.includes("update")) {
    methods.push(`    @PutMapping("/{id}")
    public ResponseEntity<${entityName}Response> update(
            @PathVariable Long id,
            ${withValidation ? "@Valid " : ""}@RequestBody ${entityName}Request request) {
        return ResponseEntity.ok(${varName}Service.update(id, request));
    }`);
  }

  if (endpoints.includes("delete")) {
    methods.push(`    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        ${varName}Service.delete(id);
        return ResponseEntity.noContent().build();
    }`);
  }

  if (endpoints.includes("search")) {
    methods.push(`    @GetMapping("/search")
    public ResponseEntity<Page<${entityName}Response>> search(
            @RequestParam String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size);
        return ResponseEntity.ok(${varName}Service.search(keyword, pageable));
    }`);
  }

  return `package ${packageName}.controller;

import ${packageName}.dto.${entityName}Request;
import ${packageName}.dto.${entityName}Response;
import ${packageName}.service.${entityName}Service;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("${path}")
@RequiredArgsConstructor
public class ${entityName}Controller {

    private final ${entityName}Service ${varName}Service;

${methods.join("\n\n")}
}
`;
}

function buildServiceInterface(
  entityName: string,
  packageName: string,
  methods: { name: string; returnType: string; params: { name: string; type: string }[]; description?: string }[]
): string {
  const customMethods = methods
    .map((m) => {
      const params = m.params.map((p) => `${p.type} ${p.name}`).join(", ");
      const doc = m.description ? `    /** ${m.description} */\n` : "";
      return `${doc}    ${m.returnType} ${m.name}(${params});`;
    })
    .join("\n\n");

  return `package ${packageName}.service;

import ${packageName}.dto.${entityName}Request;
import ${packageName}.dto.${entityName}Response;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface ${entityName}Service {

    Page<${entityName}Response> findAll(Pageable pageable);

    ${entityName}Response findById(Long id);

    ${entityName}Response create(${entityName}Request request);

    ${entityName}Response update(Long id, ${entityName}Request request);

    void delete(Long id);

    Page<${entityName}Response> search(String keyword, Pageable pageable);
${customMethods ? "\n" + customMethods : ""}
}
`;
}

function buildServiceImpl(
  entityName: string,
  packageName: string,
  methods: { name: string; returnType: string; params: { name: string; type: string }[] }[],
  withTransaction: boolean,
  withCaching: boolean
): string {
  const varName = uncapitalize(entityName);

  const cacheImport = withCaching
    ? "import org.springframework.cache.annotation.*;\n"
    : "";

  const cacheAnnotations = withCaching
    ? `    @Cacheable(value = "${varName}s", key = "#id")\n`
    : "";

  const cacheEvict = withCaching
    ? `    @CacheEvict(value = "${varName}s", allEntries = true)\n`
    : "";

  return `package ${packageName}.service.impl;

import ${packageName}.dto.${entityName}Request;
import ${packageName}.dto.${entityName}Response;
import ${packageName}.entity.${entityName};
import ${packageName}.exception.ResourceNotFoundException;
import ${packageName}.mapper.${entityName}Mapper;
import ${packageName}.repository.${entityName}Repository;
import ${packageName}.service.${entityName}Service;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
${withTransaction ? "import org.springframework.transaction.annotation.Transactional;\n" : ""}${cacheImport}
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
${withTransaction ? "@Transactional(readOnly = true)" : ""}
public class ${entityName}ServiceImpl implements ${entityName}Service {

    private final ${entityName}Repository ${varName}Repository;
    private final ${entityName}Mapper ${varName}Mapper;

    @Override
    public Page<${entityName}Response> findAll(Pageable pageable) {
        log.debug("Finding all ${varName}s with pageable: {}", pageable);
        return ${varName}Repository.findAll(pageable)
                .map(${varName}Mapper::toResponse);
    }

    @Override
${cacheAnnotations}    public ${entityName}Response findById(Long id) {
        log.debug("Finding ${varName} by id: {}", id);
        ${entityName} entity = ${varName}Repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("${entityName}", "id", id));
        return ${varName}Mapper.toResponse(entity);
    }

    @Override
${withTransaction ? "    @Transactional\n" : ""}${cacheEvict}    public ${entityName}Response create(${entityName}Request request) {
        log.info("Creating new ${varName}: {}", request);
        ${entityName} entity = ${varName}Mapper.toEntity(request);
        ${entityName} saved = ${varName}Repository.save(entity);
        return ${varName}Mapper.toResponse(saved);
    }

    @Override
${withTransaction ? "    @Transactional\n" : ""}${cacheEvict}    public ${entityName}Response update(Long id, ${entityName}Request request) {
        log.info("Updating ${varName} id={}: {}", id, request);
        ${entityName} entity = ${varName}Repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("${entityName}", "id", id));
        ${varName}Mapper.updateEntity(request, entity);
        ${entityName} updated = ${varName}Repository.save(entity);
        return ${varName}Mapper.toResponse(updated);
    }

    @Override
${withTransaction ? "    @Transactional\n" : ""}${cacheEvict}    public void delete(Long id) {
        log.info("Deleting ${varName} id={}", id);
        if (!${varName}Repository.existsById(id)) {
            throw new ResourceNotFoundException("${entityName}", "id", id);
        }
        ${varName}Repository.deleteById(id);
    }

    @Override
    public Page<${entityName}Response> search(String keyword, Pageable pageable) {
        log.debug("Searching ${varName}s with keyword: {}", keyword);
        // TODO: implement search logic
        return ${varName}Repository.findAll(pageable)
                .map(${varName}Mapper::toResponse);
    }
}
`;
}

function buildRequestDto(
  entityName: string,
  packageName: string,
  fields: { name: string; type: string; validation: string[]; validationParams?: string }[]
): string {
  const fieldLines = fields.map((f) => {
    const annotations = f.validation.map((v) => {
      if (f.validationParams && (v === "Size" || v === "Min" || v === "Max" || v === "Pattern")) {
        return `    @${v}(${f.validationParams})`;
      }
      return `    @${v}`;
    });
    const anns = annotations.length > 0 ? annotations.join("\n") + "\n" : "";
    return `${anns}    private ${f.type} ${f.name};`;
  });

  return `package ${packageName}.dto;

import jakarta.validation.constraints.*;
import lombok.*;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ${entityName}Request {

${fieldLines.join("\n\n")}
}
`;
}

function buildResponseDto(
  entityName: string,
  packageName: string,
  fields: { name: string; type: string }[]
): string {
  const fieldLines = fields.map((f) => `    private ${f.type} ${f.name};`);

  return `package ${packageName}.dto;

import lombok.*;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ${entityName}Response {

    private Long id;

${fieldLines.join("\n")}

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
`;
}

function buildMapper(entityName: string, packageName: string): string {
  return `package ${packageName}.mapper;

import ${packageName}.dto.${entityName}Request;
import ${packageName}.dto.${entityName}Response;
import ${packageName}.entity.${entityName};
import org.mapstruct.*;

@Mapper(componentModel = "spring")
public interface ${entityName}Mapper {

    ${entityName}Response toResponse(${entityName} entity);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    ${entityName} toEntity(${entityName}Request request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    void updateEntity(${entityName}Request request, @MappingTarget ${entityName} entity);
}
`;
}

function buildRepository(
  entityName: string,
  packageName: string,
  idType: string,
  customQueries: { methodName: string; returnType: string; nativeQuery?: string }[],
  withSpecification: boolean
): string {
  const specExtend = withSpecification
    ? `, JpaSpecificationExecutor<${entityName}>`
    : "";

  const specImport = withSpecification
    ? "import org.springframework.data.jpa.repository.JpaSpecificationExecutor;\n"
    : "";

  const queries = customQueries
    .map((q) => {
      const queryAnn = q.nativeQuery
        ? `    @Query("${q.nativeQuery}")\n`
        : "";
      const retType = q.returnType === "List"
        ? `List<${entityName}>`
        : q.returnType === "Page"
        ? `Page<${entityName}>`
        : `Optional<${entityName}>`;
      return `${queryAnn}    ${retType} ${q.methodName};`;
    })
    .join("\n\n");

  return `package ${packageName}.repository;

import ${packageName}.entity.${entityName};
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
${specImport}import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ${entityName}Repository extends JpaRepository<${entityName}, ${idType}>${specExtend} {

${queries || "    // Add custom query methods here"}
}
`;
}

function buildGlobalExceptionHandler(
  packageName: string,
  exceptions: { name: string; httpStatus: string; message: string }[]
): string {
  const handlers = exceptions
    .map(
      (e) => `    @ExceptionHandler(${e.name}.class)
    public ResponseEntity<ErrorResponse> handle${e.name}(${e.name} ex) {
        log.error("${e.name}: {}", ex.getMessage());
        ErrorResponse error = ErrorResponse.builder()
                .status(HttpStatus.${e.httpStatus}.value())
                .error(HttpStatus.${e.httpStatus}.getReasonPhrase())
                .message(ex.getMessage())
                .timestamp(LocalDateTime.now())
                .build();
        return ResponseEntity.status(HttpStatus.${e.httpStatus}).body(error);
    }`
    )
    .join("\n\n");

  return `package ${packageName}.exception;

import lombok.Builder;
import lombok.Data;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

${handlers}

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(MethodArgumentNotValidException ex) {
        Map<String, String> errors = new HashMap<>();
        ex.getBindingResult().getAllErrors().forEach(error -> {
            String field = ((FieldError) error).getField();
            String message = error.getDefaultMessage();
            errors.put(field, message);
        });

        ErrorResponse error = ErrorResponse.builder()
                .status(HttpStatus.BAD_REQUEST.value())
                .error("Validation Failed")
                .message("Invalid input parameters")
                .validationErrors(errors)
                .timestamp(LocalDateTime.now())
                .build();
        return ResponseEntity.badRequest().body(error);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleGeneral(Exception ex) {
        log.error("Unexpected error: ", ex);
        ErrorResponse error = ErrorResponse.builder()
                .status(HttpStatus.INTERNAL_SERVER_ERROR.value())
                .error("Internal Server Error")
                .message("An unexpected error occurred")
                .timestamp(LocalDateTime.now())
                .build();
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(error);
    }

    @Data
    @Builder
    public static class ErrorResponse {
        private int status;
        private String error;
        private String message;
        private Map<String, String> validationErrors;
        private LocalDateTime timestamp;
    }
}
`;
}

function buildCustomException(packageName: string, name: string, message: string): string {
  return `// File: src/main/java/${packageName.replace(/\./g, "/")}/exception/${name}.java

package ${packageName}.exception;

public class ${name} extends RuntimeException {

    public ${name}(String message) {
        super(message);
    }

    public ${name}(String resourceName, String fieldName, Object fieldValue) {
        super(String.format("%s not found with %s: '%s'", resourceName, fieldName, fieldValue));
    }
}
`;
}

function buildBaseApplicationYml(database: string, profiles: string[]): string {
  const dbDriver =
    database === "postgresql"
      ? "org.postgresql.Driver"
      : database === "mysql"
      ? "com.mysql.cj.jdbc.Driver"
      : "org.h2.Driver";

  return `spring:
  application:
    name: my-spring-boot-app
  profiles:
    active: \${SPRING_PROFILES_ACTIVE:${profiles[0] || "dev"}}
  jpa:
    open-in-view: false
    hibernate:
      ddl-auto: validate
    properties:
      hibernate:
        format_sql: true
  datasource:
    driver-class-name: ${dbDriver}

server:
  port: \${SERVER_PORT:8080}
  servlet:
    context-path: /api
`;
}

function buildApplicationYml(database: string, features: string[], profile: string): string {
  const isProd = profile === "prod";

  let dbUrl: string;
  if (database === "postgresql") {
    dbUrl = isProd
      ? "${DATABASE_URL:jdbc:postgresql://localhost:5432/myapp_prod}"
      : "jdbc:postgresql://localhost:5432/myapp_dev";
  } else if (database === "mysql") {
    dbUrl = isProd
      ? "${DATABASE_URL:jdbc:mysql://localhost:3306/myapp_prod}"
      : "jdbc:mysql://localhost:3306/myapp_dev";
  } else if (database === "h2") {
    dbUrl = "jdbc:h2:mem:testdb";
  } else {
    dbUrl = isProd
      ? "${MONGODB_URI:mongodb://localhost:27017/myapp_prod}"
      : "mongodb://localhost:27017/myapp_dev";
  }

  let config = `spring:
  datasource:
    url: ${dbUrl}
    username: \${DB_USERNAME:${isProd ? "${DB_USERNAME}" : "postgres"}}
    password: \${DB_PASSWORD:${isProd ? "${DB_PASSWORD}" : "postgres"}}
  jpa:
    hibernate:
      ddl-auto: ${isProd ? "validate" : "update"}
    show-sql: ${!isProd}
`;

  if (features.includes("logging")) {
    config += `
logging:
  level:
    root: ${isProd ? "WARN" : "INFO"}
    com.example: ${isProd ? "INFO" : "DEBUG"}
    org.springframework.web: ${isProd ? "WARN" : "DEBUG"}
    org.hibernate.SQL: ${isProd ? "WARN" : "DEBUG"}
`;
  }

  if (features.includes("actuator")) {
    config += `
management:
  endpoints:
    web:
      exposure:
        include: ${isProd ? "health,info,metrics" : "health,info,metrics,env,beans"}
  endpoint:
    health:
      show-details: ${isProd ? "never" : "always"}
`;
  }

  if (features.includes("swagger") && !isProd) {
    config += `
springdoc:
  api-docs:
    path: /api-docs
  swagger-ui:
    path: /swagger-ui.html
`;
  }

  if (features.includes("redis")) {
    config += `
  data:
    redis:
      host: \${REDIS_HOST:localhost}
      port: \${REDIS_PORT:6379}
`;
  }

  if (features.includes("kafka")) {
    config += `
  kafka:
    bootstrap-servers: \${KAFKA_BOOTSTRAP_SERVERS:localhost:9092}
    consumer:
      group-id: my-app-group
      auto-offset-reset: earliest
`;
  }

  return config;
}

function analyzePomDependencies(content: string): string {
  const issues: string[] = [];
  const suggestions: string[] = [];

  // Check for common issues
  if (content.includes("spring-boot-starter-web") && content.includes("spring-boot-starter-webflux")) {
    issues.push("⚠️  Both spring-boot-starter-web (Servlet) and spring-boot-starter-webflux (Reactive) detected. Choose one paradigm.");
  }

  if (content.includes("javax.") && content.includes("jakarta.")) {
    issues.push("⚠️  Mixed javax.* and jakarta.* imports detected. Spring Boot 3.x uses jakarta namespace.");
  }

  if (!content.includes("spring-boot-starter-test")) {
    suggestions.push("💡 Consider adding spring-boot-starter-test for testing support.");
  }

  if (!content.includes("spring-boot-starter-validation")) {
    suggestions.push("💡 Consider adding spring-boot-starter-validation for @Valid annotations.");
  }

  if (content.includes("lombok") && !content.includes("lombok-mapstruct-binding")) {
    suggestions.push("💡 Using Lombok with MapStruct? Add lombok-mapstruct-binding for compatibility.");
  }

  if (!content.includes("spring-boot-starter-actuator")) {
    suggestions.push("💡 Consider adding spring-boot-starter-actuator for health checks and metrics.");
  }

  if (content.includes("<version>") && !content.includes("<dependencyManagement>")) {
    suggestions.push("💡 Consider using <dependencyManagement> or Spring Boot BOM to manage versions centrally.");
  }

  if (content.includes("junit-jupiter") && content.includes("junit-vintage")) {
    issues.push("⚠️  Both JUnit 5 (jupiter) and JUnit 4 (vintage) detected. Migrate fully to JUnit 5.");
  }

  if (content.includes("spring-boot-devtools") && !content.includes("<optional>true</optional>")) {
    suggestions.push("💡 Mark spring-boot-devtools as <optional>true</optional> to prevent transitive inclusion.");
  }

  if (issues.length === 0 && suggestions.length === 0) {
    return "✅ No issues detected in pom.xml. Dependencies look healthy!";
  }

  let result = "";
  if (issues.length > 0) {
    result += `Issues Found:\n\n${issues.join("\n")}\n\n`;
  }
  if (suggestions.length > 0) {
    result += `Suggestions:\n\n${suggestions.join("\n")}`;
  }

  return result.trim();
}
