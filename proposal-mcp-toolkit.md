# Proposal: Dùng MCP Server làm Centralized Toolkit cho AI Coding

## Vấn đề hiện tại

Mỗi lần tạo project mới, chúng ta phải:

- Copy lại file conventions, coding standards vào project
- Cấu hình lại AI để nó hiểu cách team mình code
- Nhớ (hoặc quên) các rules đã thống nhất trước đó
- Mỗi người tự setup một kiểu, không đồng bộ

Với team làm nhiều mảng (React Native, iOS, Android, Backend), vấn đề này nhân lên gấp bội.

## Khác biệt khi có toolkit

### ❌ Không có MCP toolkit

```
Bạn: "Tạo màn hình Login cho app RN"

AI: Tạo code... nhưng:
- Dùng class component (team mình dùng functional)
- Đặt file ở src/screens/Login.tsx (team mình dùng src/features/auth/)
- Dùng axios (team mình dùng react-query + fetch)
- Không có error handling theo pattern team
- Không biết UI kit team đang xài

→ Phải sửa lại 70% code, hoặc giải thích lại mỗi lần.
```

### ✅ Có MCP toolkit

```
Bạn: "Tạo màn hình Login cho app RN"

AI (đọc conventions từ MCP server):
- Dùng functional component + TypeScript
- Đặt đúng src/features/auth/screens/LoginScreen.tsx
- Dùng react-query + API service layer theo pattern team
- Error handling đúng chuẩn
- Import đúng UI components team đang dùng

→ Code ra gần như dùng được luôn.
```

## Giải pháp đề xuất

Tạo các **MCP Server** chuyên biệt cho từng mảng, cài **một lần** ở cấp user, tự động available cho mọi project.

```
MCP config (cài 1 lần trên máy)
│
├── mcp-react-native-toolkit   → khi code RN
├── mcp-ios-toolkit             → khi code iOS
├── mcp-android-toolkit         → khi code Android
└── mcp-backend-toolkit         → khi code Backend
```

---

## MCP là gì?

### Ai phát triển?

MCP (Model Context Protocol) là giao thức mở do **Anthropic** (công ty đứng sau Claude AI) khởi xướng, hiện đã được adopt bởi:

- GitHub (Copilot)
- Google (Gemini)
- Microsoft (VS Code)
- JetBrains
- Cursor, Windsurf, và hàng loạt AI tools khác

Đây không phải side project — nó đang trở thành **chuẩn chung** để AI giao tiếp với tools bên ngoài.

### MCP Server cung cấp 3 thứ

| Thành phần | Vai trò | Ví dụ |
|-----------|---------|-------|
| **📖 Resources** | Tài liệu, conventions mà AI đọc được | Coding standards, folder structure guide |
| **🔧 Tools** | Hành động mà AI thực thi được | Scaffold component, check conventions |
| **💬 Prompts** | Workflow có sẵn để AI follow từng bước | "Tạo màn hình mới theo chuẩn team" |

> Cả 3 gộp trong **1 server duy nhất**. Cài 1 lần, dùng mọi nơi.

### Hiểu đơn giản

| Loại | Giống như... | AI làm gì với nó |
|------|-------------|-------------------|
| 📖 Resource | Cuốn sổ tay team | AI mở ra đọc khi cần tham khảo |
| 🔧 Tool | Nút bấm trên máy | AI bấm để thực hiện hành động |
| 💬 Prompt | Quy trình có sẵn | AI follow từng bước như checklist |

---

## 3 layer phối hợp: Resources + Tools + Prompts

MCP không chỉ cung cấp tool rời rạc. Sức mạnh thật sự là khi 3 layer phối hợp với nhau:

```
┌──────────────────────────────────────────────────────────────┐
│  💬 PROMPTS = "Skill" điều phối AI                           │
│  ─────────────────────────────────────                       │
│  Hướng dẫn AI: đọc gì, dùng tool nào, theo thứ tự nào       │
│                                                              │
│  Ví dụ prompt "Tạo feature mới":                             │
│    1. Đọc resource 'folder-structure'                        │
│    2. Đọc resource 'coding-conventions'                      │
│    3. Dùng tool 'generate_screen' để tạo files               │
│    4. Dùng tool 'check_conventions' để verify kết quả        │
│                                                              │
├──────────────────────────────────────────────────────────────┤
│  📖 RESOURCES = Kiến thức nền                                │
│  ─────────────────────────────────────                       │
│  Tài liệu team: conventions, patterns, checklist             │
│  → AI đọc để biết "đúng" là như thế nào                      │
│                                                              │
├──────────────────────────────────────────────────────────────┤
│  🔧 TOOLS = Khả năng thực thi                               │
│  ─────────────────────────────────────                       │
│  Hành động cụ thể: generate code, check, scaffold            │
│  → AI gọi để thực hiện công việc                             │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

### Tại sao cần cả 3?

| Chỉ có... | Vấn đề |
|-----------|--------|
| Tools (không có Resources, Prompts) | AI có khả năng nhưng không biết conventions → generate code sai chuẩn |
| Resources (không có Tools, Prompts) | AI biết rules nhưng không tự làm được → vẫn phải code tay |
| Tools + Resources (không có Prompts) | AI có khả năng + kiến thức nhưng dùng lung tung, không theo quy trình |
| **Cả 3 phối hợp** | AI biết rules, có khả năng thực thi, và follow đúng quy trình team đặt ra ✅ |

### Prompt chính là "Skill"

Nhiều AI editor có khái niệm "skill" — hướng dẫn AI thực hiện task theo cách cụ thể. Trong MCP, **Prompt đóng vai trò đó**:

- Prompt biết resource nào cần đọc trước
- Prompt biết tool nào cần gọi, theo thứ tự nào
- Prompt đảm bảo AI không tự ý bỏ bước hay làm sai quy trình

> Không có Prompt → AI có tools nhưng dùng tuỳ hứng.
> Có Prompt → AI follow đúng workflow team thiết kế.

---

## Minh hoạ: mcp-react-native-toolkit chứa những gì?

```
┌─────────────────────────────────────────────────────────────────┐
│          mcp-react-native-toolkit                               │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  📖 RESOURCES (Tài liệu AI đọc khi cần)                        │
│  ─────────────────────────────────────────                      │
│  ├── Coding Conventions                                         │
│  │     Naming rules, TypeScript strict, format code             │
│  ├── Folder Structure                                           │
│  │     Cấu trúc thư mục chuẩn cho mọi project RN              │
│  ├── Thư viện Approved                                          │
│  │     Navigation, State, UI Kit, HTTP client team dùng         │
│  ├── API Patterns                                               │
│  │     Cách gọi API, xử lý lỗi, retry, caching                │
│  ├── Performance Checklist                                      │
│  │     Tối ưu FlatList, memo, image, bundle size               │
│  └── PR Checklist                                               │
│        Những gì cần check trước khi tạo Pull Request            │
│                                                                 │
│  🔧 TOOLS (Hành động AI thực hiện khi được yêu cầu)            │
│  ─────────────────────────────────────────                      │
│  ├── generate_component                                         │
│  │     Tạo component mới đúng chuẩn team                       │
│  ├── generate_screen                                            │
│  │     Tạo màn hình với navigation typing đầy đủ               │
│  ├── generate_hook                                              │
│  │     Tạo custom hook với TypeScript                           │
│  ├── generate_api_service                                       │
│  │     Tạo API service layer có typed endpoints                 │
│  ├── check_conventions                                          │
│  │     Kiểm tra code có đúng conventions team không             │
│  └── check_large_dependencies                                   │
│        Phân tích package.json, cảnh báo thư viện quá nặng      │
│                                                                 │
│  💬 PROMPTS (Workflow có sẵn, AI follow từng bước)              │
│  ─────────────────────────────────────────                      │
│  ├── "Setup project mới"                                        │
│  │     AI biết cần init gì, cài gì, cấu hình gì               │
│  ├── "Tạo feature module"                                       │
│  │     AI tạo đúng folder structure + files cần thiết           │
│  ├── "Review code trước PR"                                     │
│  │     AI check theo PR checklist của team                      │
│  └── "Upgrade React Native version"                             │
│        AI hướng dẫn từng bước upgrade an toàn                   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Tương tự cho các mảng khác:

```
┌─────────────────────────┐  ┌─────────────────────────┐
│  mcp-ios-toolkit        │  │  mcp-android-toolkit    │
├─────────────────────────┤  ├─────────────────────────┤
│ 📖 Swift conventions    │  │ 📖 Kotlin conventions   │
│ 📖 MVVM patterns        │  │ 📖 MVVM + Clean Arch    │
│ 📖 Human Interface Guide│  │ 📖 Material Design rules│
│ 🔧 Generate ViewModel   │  │ 🔧 Generate ViewModel   │
│ 🔧 Generate UseCase     │  │ 🔧 Generate UseCase     │
│ 🔧 Pod/SPM check        │  │ 🔧 Gradle dependency    │
│ 💬 "Tạo màn hình mới"  │  │ 💬 "Tạo màn hình mới"  │
│ 💬 "Setup module"       │  │ 💬 "Setup module"       │
└─────────────────────────┘  └─────────────────────────┘

┌─────────────────────────┐
│  mcp-backend-toolkit    │
├─────────────────────────┤
│ 📖 API design standards │
│ 📖 Database conventions │
│ 📖 Auth/Security guide  │
│ 🔧 Generate endpoint    │
│ 🔧 Generate migration   │
│ 🔧 Check API contract   │
│ 💬 "Tạo CRUD resource"  │
│ 💬 "Setup microservice" │
└─────────────────────────┘
```

---

## Tại sao MCP chứ không phải rules file riêng từng editor?

Mỗi AI editor có **format riêng** cho việc cấu hình AI:

- `.kiro/steering/` → chỉ hoạt động trong Kiro
- `.cursorrules` → chỉ hoạt động trong Cursor
- `.github/copilot-instructions.md` → chỉ hoạt động trong GitHub Copilot
- `.windsurfrules` → chỉ hoạt động trong Windsurf

**Vấn đề**: Đổi editor = viết lại. Team có nhiều người dùng nhiều editor = maintain nhiều bản.

**MCP là giao thức chung** — viết 1 lần, chạy trên mọi nền tảng:

| Nền tảng | Hỗ trợ MCP |
|----------|------------|
| Kiro | ✅ |
| Claude Desktop | ✅ |
| Cursor | ✅ |
| Windsurf | ✅ |
| VS Code Copilot (GitHub) | ✅ |
| Continue | ✅ |
| Cline | ✅ |

Chạy được trên mọi OS: **macOS ✅ · Windows ✅ · Linux ✅**

> **Viết 1 lần → Dùng ở bất kỳ editor nào, OS nào, miễn là hỗ trợ MCP.**

### So sánh tổng thể

| Tiêu chí | Copy file thủ công | Rules file riêng editor | MCP Server |
|----------|--------------------|-----------------------|------------|
| Cài đặt | Mỗi project | Mỗi project | Một lần |
| Cập nhật | Phải copy lại | Phải update từng project | Update server, mọi project tự có |
| Chia sẻ team | Khó đồng bộ | Git submodule? | Git + npm/npx |
| Chạy tool/command | Không | Không | Có |
| Cross-editor | ❌ | ❌ Mỗi editor 1 format | ✅ Mọi editor hỗ trợ MCP |
| Cross-OS | ✅ (nhưng thủ công) | ✅ (nhưng chỉ 1 editor) | ✅ macOS / Windows / Linux |
| AI đọc tự động | Không | Có (always-on) | Cần gọi qua Prompt hoặc yêu cầu |

---

## Chia sẻ & phân phối qua Git

MCP server chỉ là 1 project code bình thường — đẩy lên Git, ai cũng lấy về dùng được ngay.

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  Developer A          Git Repository         Developer B    │
│  ───────────          ──────────────         ───────────    │
│                                                             │
│  Viết/cập nhật   →    push lên Git     ←    pull về dùng   │
│  conventions          (GitHub/GitLab)        cài 1 lệnh    │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 3 cách cài

**Cách 1: Chạy trực tiếp từ Git (không cần publish npm)**

```json
{
  "mcpServers": {
    "react-native-toolkit": {
      "command": "npx",
      "args": ["-y", "github:our-team/mcp-react-native-toolkit"]
    }
  }
}
```

**Cách 2: Publish lên npm (dùng cho team lớn)**

```json
{
  "mcpServers": {
    "react-native-toolkit": {
      "command": "npx",
      "args": ["-y", "@our-team/mcp-react-native-toolkit@latest"]
    }
  }
}
```

**Cách 3: Clone về chạy local (khi đang develop/thử nghiệm)**

```json
{
  "mcpServers": {
    "react-native-toolkit": {
      "command": "node",
      "args": ["/path/to/mcp-react-native-toolkit/dist/index.js"]
    }
  }
}
```

### Vị trí file config tuỳ editor

- **Kiro**: `~/.kiro/settings/mcp.json`
- **Cursor**: `~/.cursor/mcp.json`
- **Claude Desktop**: `~/Library/Application Support/Claude/claude_desktop_config.json`
- **VS Code Copilot**: `.vscode/mcp.json`

### Workflow vận hành

1. **Ai cũng đóng góp được** — sửa conventions, thêm tool → tạo PR như code bình thường
2. **Review & merge** — team review trước khi apply
3. **Tự động cập nhật** — dùng `@latest` thì mỗi lần mở editor sẽ có version mới nhất
4. **Versioning** — pin version cụ thể nếu cần ổn định

> MCP server = code trên Git. Quản lý bằng Git workflow quen thuộc.
> Không có gì mới phải học.

---

## Lợi ích

1. **Một nguồn sự thật** — Conventions, tools ở một chỗ, ai cũng dùng giống nhau
2. **Zero setup cho project mới** — Tạo project, bắt đầu code, AI đã biết cách làm
3. **Dễ cập nhật** — Sửa 1 chỗ, apply cho tất cả
4. **Tái sử dụng** — Member mới join team, cài 1 lệnh là xong
5. **Mở rộng được** — Thêm mảng mới? Tạo thêm MCP server
6. **Không lock-in** — Đổi editor hay OS bất cứ lúc nào, MCP server vẫn dùng được

---

## Kế hoạch triển khai

| Phase | Nội dung | Timeline |
|-------|----------|----------|
| 1 | Tạo MCP server đầu tiên (React Native) với resources cơ bản | 1-2 tuần |
| 2 | Thêm tools (scaffold, lint check) | 1 tuần |
| 3 | Team dùng thử, thu thập feedback | 1 tuần |
| 4 | Mở rộng sang iOS / Android / Backend | Theo nhu cầu |

---

## Hạn chế & Tradeoffs (trung thực)

| Hạn chế | Giải pháp |
|---------|-----------|
| Resources không "always-on" — AI cần được yêu cầu hoặc gọi Prompt để đọc | Tạo Prompt mặc định kiểu "Đọc conventions trước khi code" |
| Cần maintain MCP server (code, publish, version) | Đầu tư ban đầu, nhưng tiết kiệm lâu dài |
| Mỗi editor config MCP hơi khác vị trí file | Viết guide setup 1 lần cho team |
| Nếu MCP server bị lỗi, AI mất access conventions | Có fallback: vẫn code được, chỉ không theo chuẩn tự động |

> MCP không phải silver bullet. Nhưng so với copy file thủ công hay maintain rules file cho từng editor, nó giải quyết đúng vấn đề với effort hợp lý.

---

## FAQ / Phản biện thường gặp

**Q: "Sao không dùng rules file (.cursorrules, copilot-instructions...) cho đơn giản?"**

A: Rules file chỉ chạy trên 1 editor cụ thể. Team có người dùng nhiều editor khác nhau → phải maintain nhiều bản. MCP viết 1 lần chạy mọi nơi.

**Q: "Có phải over-engineering không?"**

A: Nếu team chỉ có 1 người, 1 project, 1 editor — thì đúng là overkill. Nhưng team nhiều mảng, nhiều người, nhiều project mới liên tục → centralize toolkit tiết kiệm rất nhiều thời gian.

**Q: "MCP còn mới, lỡ nó chết thì sao?"**

A: MCP được Anthropic, Google, Microsoft, GitHub đồng adopt. Rủi ro thấp. Và dù MCP "chết", nội dung bên trong vẫn là text thuần — migrate sang format khác rất dễ.

**Q: "AI không tự đọc resource thì khác gì không có?"**

A: Dùng **Prompts** trong MCP để giải quyết. Khi user chọn 1 prompt (VD: "Tạo feature mới"), prompt đó kèm instruction bắt AI đọc conventions trước khi thực hiện.

**Q: "Tạo MCP server có khó không?"**

A: Không. MCP SDK có sẵn cho TypeScript và Python. Một resource đơn giản chỉ là trả về string text. Tool cũng chỉ là 1 function. Có thể bắt đầu với resource-only trong vài giờ.

---

## Tổng kết

MCP Server là **lớp phân phối cross-platform** giúp team:

- Không phải copy file lung tung
- AI assistant luôn biết cách team mình làm việc
- Mọi người code theo cùng một chuẩn mà không cần nhớ
- Không bị lock-in vào một editor hay OS nào

> Hãy nghĩ MCP như một "plugin" mà mọi AI editor đều đọc được.
> Rules file riêng editor giống như app chỉ chạy trên 1 hệ điều hành.

---

*Có câu hỏi? Ping mình để discuss thêm.*
