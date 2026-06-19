import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const RESOURCES_DIR = join(__dirname, "..", "src", "resources");

function loadResource(filename: string): string {
  try {
    return readFileSync(join(RESOURCES_DIR, filename), "utf-8");
  } catch {
    return `Resource file ${filename} not found.`;
  }
}

export function registerResources(server: McpServer) {
  // ─── Project Structure Guide ────────────────────────────────────────────
  server.resource(
    "project-structure-guide",
    "guide://spring-boot/project-structure",
    {
      description:
        "Recommended package structure for scalable Spring Boot applications",
      mimeType: "text/markdown",
    },
    async () => ({
      contents: [
        {
          uri: "guide://spring-boot/project-structure",
          text: loadResource("project-structure.md"),
          mimeType: "text/markdown",
        },
      ],
    })
  );

  // ─── Security Best Practices ────────────────────────────────────────────
  server.resource(
    "security-guide",
    "guide://spring-boot/security",
    {
      description:
        "Security best practices: JWT, OAuth2, CORS, CSRF, rate limiting",
      mimeType: "text/markdown",
    },
    async () => ({
      contents: [
        {
          uri: "guide://spring-boot/security",
          text: loadResource("security-checklist.md"),
          mimeType: "text/markdown",
        },
      ],
    })
  );

  // ─── Layered Architecture Guide ─────────────────────────────────────────
  server.resource(
    "architecture-guide",
    "guide://spring-boot/layered-architecture",
    {
      description:
        "Layered architecture patterns: Controller → Service → Repository with DTOs and Mappers",
      mimeType: "text/markdown",
    },
    async () => ({
      contents: [
        {
          uri: "guide://spring-boot/layered-architecture",
          text: loadResource("layered-architecture.md"),
          mimeType: "text/markdown",
        },
      ],
    })
  );

  // ─── API Design Guide ──────────────────────────────────────────────────
  server.resource(
    "api-design-guide",
    "guide://spring-boot/api-design",
    {
      description:
        "RESTful API design patterns: versioning, pagination, filtering, error responses",
      mimeType: "text/markdown",
    },
    async () => ({
      contents: [
        {
          uri: "guide://spring-boot/api-design",
          text: loadResource("api-design.md"),
          mimeType: "text/markdown",
        },
      ],
    })
  );
}
