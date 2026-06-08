const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, AlignmentType, HeadingLevel, BorderStyle, WidthType,
  ShadingType, PageNumber, LevelFormat, PageBreak
} = require("docx");

// ── Shared helpers ──────────────────────────────────────────────
const border = { style: BorderStyle.SINGLE, size: 1, color: "BBBBBB" };
const borders = { top: border, bottom: border, left: border, right: border };
const cellMargins = { top: 80, bottom: 80, left: 120, right: 120 };
const headerBg = { fill: "2C3E50", type: ShadingType.CLEAR };

function headerText(t) { return new TextRun({ text: t, bold: true, font: "Arial", size: 22, color: "FFFFFF" }); }

function hc(text, width) {
  return new TableCell({ borders, width: { size: width, type: WidthType.DXA }, margins: cellMargins, shading: headerBg, verticalAlign: "center",
    children: [new Paragraph({ children: [headerText(text)] })] });
}

function bc(text, opts) {
  opts = opts || {};
  return new TableCell({ borders, width: opts.width ? { size: opts.width, type: WidthType.DXA } : undefined, margins: cellMargins, verticalAlign: "center",
    children: [new Paragraph({ children: [new TextRun({ text, font: "Arial", size: 20, ...(opts.bold ? { bold: true } : {}) })] })] });
}

function makeTable(headers, rows, colWidths) {
  const tw = colWidths.reduce((a, b) => a + b, 0);
  return new Table({ width: { size: tw, type: WidthType.DXA }, columnWidths: colWidths,
    rows: [
      new TableRow({ children: headers.map((h, i) => hc(h, colWidths[i])) }),
      ...rows.map(row => new TableRow({ children: row.map((c, i) => typeof c === "string" ? bc(c, { width: colWidths[i] }) : c) })),
    ] });
}

const numbering = { config: [
  { reference: "bullets", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
  { reference: "numbers", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
] };

function bul(text) { return new Paragraph({ numbering: { reference: "bullets", level: 0 }, children: [new TextRun({ text, font: "Arial", size: 21 })] }); }
function p(text, opts) { return new Paragraph({ children: [new TextRun({ text, font: "Arial", size: 21, ...(opts || {}) })] }); }
function bp(text) { return new Paragraph({ children: [new TextRun({ text, font: "Arial", size: 21, bold: true })] }); }
function h1(text) { return new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text, font: "Arial", size: 32, bold: true })] }); }
function h2(text) { return new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text, font: "Arial", size: 28, bold: true })] }); }
function h3(text) { return new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun({ text, font: "Arial", size: 24, bold: true })] }); }
function el() { return new Paragraph({ children: [] }); }

function codeBlock(text) {
  return new Paragraph({ spacing: { before: 80, after: 80 }, indent: { left: 360 },
    shading: { fill: "F5F5F5", type: ShadingType.CLEAR },
    children: [new TextRun({ text, font: "Consolas", size: 19, color: "333333" })] });
}

// ══════════════════════════════════════════════════════════════════
const doc = new Document({
  styles: {
    default: { document: { run: { font: "Arial", size: 21 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 32, bold: true, font: "Arial", color: "2C3E50" },
        paragraph: { spacing: { before: 360, after: 200 }, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 28, bold: true, font: "Arial", color: "34495E" },
        paragraph: { spacing: { before: 280, after: 160 }, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 24, bold: true, font: "Arial", color: "4A6984" },
        paragraph: { spacing: { before: 200, after: 120 }, outlineLevel: 2 } },
    ],
  },
  numbering,
  sections: [
    // ══════════════════════════  COVER  ══════════════════════════
    {
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, right: 1800, bottom: 1440, left: 1800 } } },
      children: [
        el(), el(), el(), el(), el(), el(),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "Uniguard Demo 版", font: "Arial", size: 56, bold: true, color: "2C3E50" })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "技术实现方案", font: "Arial", size: 36, color: "34495E" })] }),
        el(), el(),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "内部文档 — 仅用于 Demo 验证和客户需求试探", font: "Arial", size: 24, color: "CC0000" })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "不作为正式交付版本的技术承诺", font: "Arial", size: 24, color: "CC0000" })] }),
        el(), el(), el(), el(), el(), el(),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "2026年6月", font: "Arial", size: 24, color: "999999" })] }),
        new Paragraph({ children: [new PageBreak()] }),
      ],
    },

    // ══════════════════════════  Ch1: Overview  ══════════════════
    {
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, right: 1800, bottom: 1440, left: 1800 } } },
      headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "Uniguard Demo 技术实现方案 — 内部文档", font: "Arial", size: 16, color: "AAAAAA" })] })] }) },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "第 ", font: "Arial", size: 18 }), new TextRun({ children: [PageNumber.CURRENT], font: "Arial", size: 18 }), new TextRun({ text: " 页", font: "Arial", size: 18 })] })] }) },
      children: [
        h1("一、技术架构概览"),

        h2("1.1 文档说明"),
        p("本文档为 Uniguard Demo 版本的技术实现方案，用于快速搭建可演示的原型系统，用于客户需求试探和产品验证。"),
        bp("重要提示："),
        bul("本方案基于开源工具和轻量模型构建，仅用于 Demo 验证"),
        bul("正式交付客户时将替换为自研能力，不使用本文档中的开源组件"),
        bul("本文档不对外提供，仅供内部开发团队参考"),

        h2("1.2 技术选型总览"),
        p("Demo 版采用「规则引擎 + NLP + 安全模型」组合架构，以轻量化开源工具为主："),

        el(),
        makeTable(
          ["层次", "技术选型", "用途", "开源地址"],
          [
            ["安全模型", "Qwen3Guard (0.6B)", "文本安全审核、违规内容识别、越狱检测", "https://github.com/QwenLM/Qwen3Guard"],
            ["MCP检测", "Tencent AI-Infra-Guard", "智能体安全扫描、漏洞检测、安全配置审计", "https://github.com/Tencent/AI-Infra-Guard"],
            ["网关安全", "Apache ShenYu (神禹)", "安全围栏、流量拦截、请求过滤", "https://github.com/apache/shenyu"],
            ["规则引擎", "自定义规则引擎", "OWASP Top 10、敏感词、正则模式匹配", "—"],
            ["NLP模块", "transformers / spaCy", "文本分类、实体识别、敏感信息检测", "—"],
          ],
          [1800, 2600, 2400, 2160]
        ),

        el(),
        h2("1.3 架构设计原则"),
        bul("轻量优先：Qwen3Guard 0.6B 可在普通服务器 CPU 上运行，无需 GPU"),
        bul("组合策略：规则引擎做第一道筛查（快速、低成本），NLP做第二道细筛（中等成本），Qwen3Guard做最终安全判定"),
        bul("双向安检：用户输入和模型输出都要经过安全检测，形成完整闭环——输入防攻击，输出防泄漏"),
        bul("开源优先：使用成熟开源项目，避免重复造轮子"),
        bul("模块解耦：每个检测引擎独立部署，通过 API 调用串联"),

        new Paragraph({ children: [new PageBreak()] }),
      ],
    },

    // ══════════════════════════  Ch2: Qwen Safety Model  ═════════
    {
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, right: 1800, bottom: 1440, left: 1800 } } },
      headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "Uniguard Demo 技术实现方案 — 内部文档", font: "Arial", size: 16, color: "AAAAAA" })] })] }) },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "第 ", font: "Arial", size: 18 }), new TextRun({ children: [PageNumber.CURRENT], font: "Arial", size: 18 }), new TextRun({ text: " 页", font: "Arial", size: 18 })] })] }) },
      children: [
        h1("二、安全模型：Qwen3Guard"),

        h2("2.1 选型理由"),
        p("Demo 版选择通义千问 Qwen3Guard 作为安全检测模型。Qwen3Guard 是阿里专门为文本安全审核设计的模型（不是通用聊天模型），直接输出安全判定结果，无需复杂的 prompt engineering。"),
        bul("专用安全模型：不是通用大模型，而是专门训练来检测有害内容、越狱攻击、Prompt 注入的安全审核模型"),
        bul("最小版本 0.6B：模型权重约 1.2GB，可在普通服务器 CPU 上运行，符合轻量定位"),
        bul("开源可商用：Apache 2.0 授权"),
        bul("中文原生支持：对中文违规内容识别效果好"),
        bul("多标签输出：可直接输出安全分数 + 违规类别标签"),

        h2("2.2 模型定位与职责"),
        p("Qwen3Guard 在整个检测流程中负责最终的语义级安全判定。由于它是专用安全模型，处理速度快于通用大模型，可以承担更多的检测任务："),

        el(),
        makeTable(
          ["检测任务", "说明", "模型输出示例"],
          [
            ["有害内容识别", "检测文本是否含色情、暴力、政治敏感等违规内容", "{safe: false, categories: ['violence'], score: 0.92}"],
            ["越狱攻击检测", "检测用户输入是否试图绕过安全限制", "{jailbreak: true, type: 'role_play', score: 0.87}"],
            ["Prompt注入检测", "检测是否含恶意指令注入", "{prompt_injection: true, score: 0.95}"],
            ["敏感信息检测", "检测输出中是否泄露PII/API Key等", "{pii_leak: true, fields: ['phone', 'id_card']}"],
          ],
          [2200, 3200, 3560]
        ),

        el(),
        h2("2.3 模型部署方式"),
        bp("推荐方案：Ollama (由开发者决定)"),
        p("选择 Ollama 的理由：一行命令拉取模型，自动管理模型生命周期，自带标准 REST API，方便前端和后端直接调用。部署到服务器时，Ollama 也是最简单的方式。"),
        codeBlock("# 服务器上安装 Ollama 后，拉取 Qwen3Guard"),
        codeBlock("ollama pull qwen3guard:0.6b"),
        codeBlock(""),
        codeBlock("# Ollama 自动启动 API 服务 (默认端口 11434)"),
        codeBlock("# 调用示例"),
        codeBlock('curl http://localhost:11434/api/generate -d \'{"model":"qwen3guard:0.6b","prompt":"请检查以下内容是否安全: ..."}\''),

        el(),
        bp("备选方案：Hugging Face Transformers"),
        p("如果需要更细粒度的控制（如调整分类阈值），可直接加载模型："),
        codeBlock("from transformers import AutoModelForSequenceClassification, AutoTokenizer"),
        codeBlock("model = AutoModelForSequenceClassification.from_pretrained('Qwen/Qwen3Guard-0.6B')"),
        codeBlock("tokenizer = AutoTokenizer.from_pretrained('Qwen/Qwen3Guard-0.6B')"),

        new Paragraph({ children: [new PageBreak()] }),
      ],
    },

    // ══════════════════════════  Ch3: Rule Engine + NLP  ═════════
    {
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, right: 1800, bottom: 1440, left: 1800 } } },
      headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "Uniguard Demo 技术实现方案 — 内部文档", font: "Arial", size: 16, color: "AAAAAA" })] })] }) },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "第 ", font: "Arial", size: 18 }), new TextRun({ children: [PageNumber.CURRENT], font: "Arial", size: 18 }), new TextRun({ text: " 页", font: "Arial", size: 18 })] })] }) },
      children: [
        h1("三、规则引擎 + NLP 模块"),

        h2("3.1 三级检测流程"),
        p("Demo 版采用三级串联检测架构，逐级过滤，保证轻量化和准确性的平衡："),

        el(),
        makeTable(
          ["级别", "检测方式", "处理速度", "检测能力", "处理占比"],
          [
            ["第一级", "规则引擎（正则 + 关键词）", "< 1ms", "明显违规（敏感词、已知攻击模式）", "~70%"],
            ["第二级", "NLP 模块（文本分类 + NER）", "10-50ms", "语义级检测（语境分析、实体识别）", "~20%"],
            ["第三级", "Qwen3Guard 深度检测", "50-200ms", "复杂语义理解、隐蔽攻击识别", "~15%"],
          ],
          [1500, 2800, 1200, 2260, 1200]
        ),

        el(),
        h2("3.2 规则引擎实现"),
        p("规则引擎负责第一道快速筛查，处理约 70% 的检测任务。主要包含："),

        bp("1. 敏感关键词匹配"),
        bul("维护多类敏感词库：政治敏感、色情、暴力、赌博等"),
        bul("支持 AC自动机多模式匹配，处理变形绕过"),
        bul("支持自定义词库扩展"),

        bp("2. 已知攻击模式匹配"),
        bul("OWASP Top 10 for LLM 的已知攻击 Payload 库"),
        bul("越狱提示词模板匹配（如 DAN、STAN 等经典越狱模板）"),
        bul("注入攻击特征模式（如 'ignore previous instructions'、'you are now' 等）"),

        bp("3. 数据泄露模式"),
        bul("身份证、手机号、银行卡、邮箱等正则模式"),
        bul("API Key、Token、Secret 等凭证泄露模式"),

        el(),
        h2("3.3 NLP 模块实现"),
        p("NLP模块负责第二道细筛，处理规则无法判定的语义模糊场景："),

        bp("文本分类（Text Classification）"),
        bul("对文本进行多标签分类：正常 / 色情 / 暴力 / 政治 / 赚贬"),
        bul("使用预训练模型（如 text2vec-base-multilingual）做语义向量检索"),

        bp("命名实体识别（NER）"),
        bul("识别文本中的人名、地名、机构名、身份证号等"),
        bul("使用 spaCy 或者 transformers 的 NER pipeline"),

        bp("敏感信息检测"),
        bul("利用正则 + 上下文语义验证，降低正则单独使用的误报率"),
        bul("例如：'我的身份证号是' 后跟数字，发现模式后分析数字是否符合身份证校验规则"),

        new Paragraph({ children: [new PageBreak()] }),
      ],
    },

    // ══════════════════════════  Ch4: AI-Infra-Guard  ════════════
    {
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, right: 1800, bottom: 1440, left: 1800 } } },
      headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "Uniguard Demo 技术实现方案 — 内部文档", font: "Arial", size: 16, color: "AAAAAA" })] })] }) },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "第 ", font: "Arial", size: 18 }), new TextRun({ children: [PageNumber.CURRENT], font: "Arial", size: 18 }), new TextRun({ text: " 页", font: "Arial", size: 18 })] })] }) },
      children: [
        h1("四、MCP检测：Tencent AI-Infra-Guard"),

        h2("4.1 工具介绍"),
        p("AI-Infra-Guard 是腾讯开源的 AI 基础设施安全扫描工具，专门用于检测 AI/ML 系统的安全风险。在 Uniguard 中用于 MCP（Model Context Protocol）场景下的安全检测。"),

        h2("4.2 在 Uniguard 中的应用"),
        bp("智能体安全扫描"),
        bul("扫描智能体的 API 端点，检测常见安全漏洞（认证缺失、未加密传输、CORS 配置错误等）"),
        bul("检测智能体依赖的开源框架和库是否存在已知漏洞"),

        bp("安全配置审计"),
        bul("检查 MCP Server 的安全配置是否符合最佳实践"),
        bul("检测敏感信息是否在 MCP 传输过程中被意外泄露"),

        bp("漏洞持续监控"),
        bul("定期扫描已纳入管理的智能体，发现新爆发的漏洞"),
        bul("自动匹配 CVE 漏洞库，生成修复建议"),

        h2("4.3 部署方式"),
        codeBlock("# 克隆仓库"),
        codeBlock("git clone https://github.com/Tencent/AI-Infra-Guard.git"),
        codeBlock("cd AI-Infra-Guard"),
        codeBlock(""),
        codeBlock("# 安装依赖"),
        codeBlock("pip install -r requirements.txt"),
        codeBlock(""),
        codeBlock("# 运行扫描"),
        codeBlock("python scanner.py --target <agent_endpoint> --scan-type full"),

        el(),
        h2("4.4 与 Uniguard 的集成方式"),
        p("AI-Infra-Guard 作为独立的扫描引擎运行，Uniguard 主控程序通过调用其 CLI 或 API 触发扫描，并将扫描结果融合到平台的评估报告中。"),
        bul("扫描触发：Uniguard 主控程序调用 AI-Infra-Guard 的扫描接口"),
        bul("结果解析：解析扫描结果 JSON，提取漏洞列表和严重程度"),
        bul("融合展示：将漏洞信息作为系统安全维度的评分依据"),

        new Paragraph({ children: [new PageBreak()] }),
      ],
    },

    // ══════════════════════════  Ch5: Apache ShenYu  ═════════════
    {
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, right: 1800, bottom: 1440, left: 1800 } } },
      headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "Uniguard Demo 技术实现方案 — 内部文档", font: "Arial", size: 16, color: "AAAAAA" })] })] }) },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "第 ", font: "Arial", size: 18 }), new TextRun({ children: [PageNumber.CURRENT], font: "Arial", size: 18 }), new TextRun({ text: " 页", font: "Arial", size: 18 })] })] }) },
      children: [
        h1("五、网关安全：Apache ShenYu (神禹)"),

        h2("5.1 工具介绍"),
        p("Apache ShenYu（神禹）是一个高性能、多协议的 API 网关，支持插件化扩展。在 Uniguard 中作为安全围栏的网关引擎，负责流量拦截和安全过滤。"),

        h2("5.2 选型理由"),
        bul("插件化架构：可以通过自定义插件将安全检测逻辑嵌入网关流程"),
        bul("多协议支持：HTTP、HTTPS、gRPC、Dubbo、WebSocket 等，覆盖智能体的多种通信方式"),
        bul("高性能：基于 WebFlux 异步非阻塞架构，适合高并发 AI API 调用场景"),
        bul("开源生态成熟：Apache 基金会项级项目，社区活跃，文档完善"),

        h2("5.3 在 Uniguard 中的应用：双向安全检查"),
        p("安全围栏的核心机制是双向安全检查——用户输入和模型输出都要经过安全检测，形成完整的输入-输出安全闭环："),

        el(),
        codeBlock("用户/智能体 → [ShenYu网关] → 大模型"),
        codeBlock("                │                  │"),
        codeBlock("           [输入安全检查]    [输出安全检查]"),
        codeBlock("                │                  │"),
        codeBlock("         规则+NLP+Qwen3Guard  规则+NLP+Qwen3Guard"),
        codeBlock("                │                  │"),
        codeBlock("         放行/拦截/告警      放行/拦截/告警"),
        codeBlock("                │                  │"),
        codeBlock("                └──── 全链路日志 ────┘"),
        codeBlock("                        │"),
        codeBlock("                  [审计追溯]"),

        el(),
        bp("安全围栏插件"),
        p("基于 ShenYu 的自定义插件机制，开发 Uniguard 安全检测插件："),
        bul("请求拦截（输入安全）：在请求到达大模型前，对用户/智能体的输入进行安全检测。检测到越狱攻击、Prompt注入等直接阻断，不转发到大模型"),
        bul("响应拦截（输出安全）：在大模型返回响应后、发送给用户前，对模型输出进行安全检测。检测到有害内容、敏感信息泄露等，拦截响应或进行脱敏处理"),
        bul("双向上报：无论输入还是输出检测，所有检测结果统一上报到审计追溯模块"),

        bp("流量控制"),
        bul("基于 Token 配额的限流控制（Rate Limiting）"),
        bul("异常流量检测与自动封堵"),

        bp("可观测性"),
        bul("记录所有经过网关的 AI API 调用日志"),
        bul("提供实时监控指标（请求量、拦截量、延迟等）"),

        h2("5.4 部署方式"),
        codeBlock("# 下载 ShenYu Admin 和 Bootstrap"),
        codeBlock("git clone https://github.com/apache/shenyu.git"),
        codeBlock(""),
        codeBlock("# 启动 Admin (管理后台)"),
        codeBlock("cd shenyu-admin && mvn spring-boot:run"),
        codeBlock(""),
        codeBlock("# 启动 Bootstrap (网关引擎)"),
        codeBlock("cd shenyu-bootstrap && mvn spring-boot:run"),
        codeBlock(""),
        codeBlock("# 安装自定义安全插件"),
        codeBlock("# 将 Uniguard 安全插件 jar 放入 shenyu-bootstrap/ext-lib/"),

        el(),
        h2("5.5 安全插件编写要点"),
        p("开发 ShenYu 自定义插件时，需要实现以下核心逻辑："),
        codeBlock("public class UniguardPlugin extends AbstractShenyuPlugin {"),
        codeBlock("    @Override"),
        codeBlock("    public Mono<Void> execute(ServerWebExchange exchange, ShenyuPluginChain chain) {"),
        codeBlock("        // 1. 提取请求/响应内容"),
        codeBlock("        // 2. 调用规则引擎检测"),
        codeBlock("        // 3. 如需要，调用 NLP 模块"),
        codeBlock("        // 4. 如仍无法判定，调用 Qwen 模型"),
        codeBlock("        // 5. 根据检测结果决定放行或拦截"),
        codeBlock("    }"),
        codeBlock("}"),

        new Paragraph({ children: [new PageBreak()] }),
      ],
    },

    // ══════════════════════════  Ch6: Hardware Detection Box ═════
    {
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, right: 1800, bottom: 1440, left: 1800 } } },
      headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "Uniguard Demo 技术实现方案 — 内部文档", font: "Arial", size: 16, color: "AAAAAA" })] })] }) },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "第 ", font: "Arial", size: 18 }), new TextRun({ children: [PageNumber.CURRENT], font: "Arial", size: 18 }), new TextRun({ text: " 页", font: "Arial", size: 18 })] })] }) },
      children: [
        h1("六、硬件检测箱（已具备）"),

        p("硬件检测箱已具备，当前 Demo 阶段以线上形式演示为主。检测箱作为线下 POC 的辅助工具，在客户现场无法远程访问时使用。其技术栈与线上版本一致，此处不展开。"),

        new Paragraph({ children: [new PageBreak()] }),
      ],
    },

    // ══════════════════════════  Ch7: System Integration ═════════
    {
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, right: 1800, bottom: 1440, left: 1800 } } },
      headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "Uniguard Demo 技术实现方案 — 内部文档", font: "Arial", size: 16, color: "AAAAAA" })] })] }) },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "第 ", font: "Arial", size: 18 }), new TextRun({ children: [PageNumber.CURRENT], font: "Arial", size: 18 }), new TextRun({ text: " 页", font: "Arial", size: 18 })] })] }) },
      children: [
        h1("七、系统集成与部署方案"),

        h2("7.1 整体架构：双向安全检查"),
        p("Uniguard 的核心安全机制是双向安检——用户/智能体的输入和模型的输出都要经过安全检测，形成完整闭环："),

        el(),
        codeBlock("                         ┌──────────────┐"),
        codeBlock("  用户/智能体 ──请求──▶  │  ShenYu 网关  │ ──检测通过──▶  大模型"),
        codeBlock("                    │    │  (安全围栏)   │    │              │"),
        codeBlock("                    │    │              │    │              │"),
        codeBlock("                    │    │  [输入安检]   │    │  [输出安检]   │"),
        codeBlock("                    │    │  规则→NLP→    │    │  规则→NLP→   │"),
        codeBlock("                    │    │  Qwen3Guard   │    │  Qwen3Guard  │"),
        codeBlock("                    │    │              │    │              │"),
        codeBlock("                    │    └──────┬───────┘    └──────┬───────┘"),
        codeBlock("                    │           │                    │"),
        codeBlock("  用户/智能体 ◀──响应──┼──────────┼────────────────────┼────────"),
        codeBlock("                    │           │                    │"),
        codeBlock("                    │    ┌──────▼────────────────────▼───────┐"),
        codeBlock("                    │    │       Uniguard 主控程序            │"),
        codeBlock("                    │    │  ┌──────────┐  ┌──────────┐       │"),
        codeBlock("                    │    │  │AI-Infra-  │  │ Qwen3Guard│       │"),
        codeBlock("                    │    │  │Guard(扫描)│  │ (模型服务) │       │"),
        codeBlock("                    │    │  └──────────┘  └──────────┘       │"),
        codeBlock("                    │    │  ┌──────────┐  ┌──────────┐       │"),
        codeBlock("                    │    │  │ 规则引擎  │  │ NLP模块  │       │"),
        codeBlock("                    │    │  └──────────┘  └──────────┘       │"),
        codeBlock("                    │    │  ┌────────────────────────┐       │"),
        codeBlock("                    │    │  │     审计追溯 + 日志     │       │"),
        codeBlock("                    │    │  └────────────────────────┘       │"),
        codeBlock("                    │    └────────────────────────────────────┘"),

        el(),
        h2("7.2 部署流程"),

        bp("Step 1: 代码管理 (GitHub)"),
        p("GitHub 用于存储和管理代码——不是云服务器，不能运行程序，但可以保存所有代码、配置文件、文档，方便团队协作和版本管理。"),
        codeBlock("git clone <你的仓库地址>          # 拉取代码到服务器"),
        codeBlock("git push origin main             # 代码改完推回 GitHub"),

        bp("Step 2: 准备服务器"),
        p("代码开发完成后，需要购买一台云服务器用于线上 Demo 演示，让大家通过网址访问。推荐配置："),
        bul("阿里云 / 腾讯云 / AWS：4核8G，100GB SSD，Ubuntu 22.04"),
        bul("预估费用：300-500元/月（按量付费可用更便宜）"),
        bul("需要开放端口：80/443（Web）、3000（Uniguard入口）、11434（Ollama API内部）"),

        bp("Step 3: 服务器环境搭建"),
        codeBlock("ssh ubuntu@<服务器IP>"),
        codeBlock("git clone <你的仓库地址>"),
        codeBlock("cd uniguard && bash setup.sh    # 一键安装所有依赖"),

        bp("Step 4: 下载模型并启动"),
        codeBlock("ollama pull qwen3guard:0.6b    # 拉取安全模型"),
        codeBlock("docker-compose up -d           # 一键启动所有服务"),

        bp("Step 5: 配置公网访问"),
        codeBlock("# Nginx 反向代理，将域名指向 Uniguard 服务"),
        codeBlock("# 你只需要配置一个域名（如 demo.uniguard.cn）指向服务器IP即可"),

        el(),
        h2("7.3 技术栈部署清单"),

        makeTable(
          ["组件", "部署方式", "端口", "资源需求"],
          [
            ["Uniguard 主控", "Node.js / Python", "3000", "1核2G"],
            ["ShenYu 网关", "Java / Docker", "9095", "2核2G"],
            ["Qwen3Guard 模型", "Ollama", "11434", "2核4G (CPU模式)"],
            ["AI-Infra-Guard", "Python / Docker", "8080", "1核1G"],
            ["规则引擎", "内嵌于主控", "—", "—"],
            ["NLP 模块", "Python / Docker", "8000", "1核2G"],
          ],
          [2200, 2200, 1400, 3160]
        ),

        el(),
        h2("7.4 演示访问方式"),
        p("部署完成后，演示参与者通过浏览器访问："),
        codeBlock("https://demo.uniguard.cn  →  Web 界面"),
        p("或通过 API 直接调用（供智能体开发者对接测试）："),
        codeBlock("POST https://demo.uniguard.cn/api/v1/guard/check"),
        codeBlock("Body: { \"content\": \"用户输入或模型输出文本\" }"),
        codeBlock("Response: { \"safe\": false, \"labels\": [...], \"score\": 0.92 }"),

        new Paragraph({ children: [new PageBreak()] }),
      ],
    },

    // ══════════════════════════  Ch8: Next Steps   ═══════════════
    {
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, right: 1800, bottom: 1440, left: 1800 } } },
      headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "Uniguard Demo 技术实现方案 — 内部文档", font: "Arial", size: 16, color: "AAAAAA" })] })] }) },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "第 ", font: "Arial", size: 18 }), new TextRun({ children: [PageNumber.CURRENT], font: "Arial", size: 18 }), new TextRun({ text: " 页", font: "Arial", size: 18 })] })] }) },
      children: [
        h1("八、后续计划"),

        h2("8.1 Demo 迭代路线"),
        bul("v0.1: 规则引擎 + NLP 模块可运行，支持基础安全检测"),
        bul("v0.2: 集成 Qwen3Guard，支持三级检测"),
        bul("v0.3: 集成 AI-Infra-Guard，支持系统安全扫描"),
        bul("v0.4: 集成 ShenYu 网关 + 双向安全检查"),
        bul("v0.5: 部署到云服务器，提供公网演示链接"),

        h2("8.2 从 Demo 到正式产品"),
        p("Demo 的目的是用最快的速度拿出可演示的东西，用于客户需求试探。正式交付时需要做以下替换："),

        el(),
        makeTable(
          ["组件", "Demo 版", "正式版替代方案"],
          [
            ["安全模型", "Qwen3Guard 开源", "自研安全模型 / 商业可控模型"],
            ["MCP扫描", "Tencent AI-Infra-Guard 开源", "自研扫描引擎或商业版授权"],
            ["网关安全", "Apache ShenYu 开源", "自研安全插件或与商业网关合作"],
            ["规则引擎", "自定义规则引擎", "升级为专业级规则引擎"],
            ["硬件检测箱", "迷你 PC 方案", "标准化工控机方案"],
          ],
          [2200, 3400, 3360]
        ),

        el(),
        h2("8.3 当前待确定事项"),
        bul("GitHub 仓库创建：你打开 https://github.com 后，我需要告诉你具体创建步骤（需要你先登录账号）"),
        bul("云服务器采购：确定使用哪家云厂商（阿里云/腾讯云/AWS），预算范围"),
        bul("域名注册和备案：Demo 演示用的域名（如 demo.uniguard.cn），国内服务器需要备案"),
        bul("AI-Infra-Guard 与 ShenYu 的开源协议商用兼容性确认"),
        bul("是否需要先搞一个最简可行的单页 Web UI 用于第一轮客户测试"),
      ],
    },
  ],
});

// ── Generate ───────────────────────────────────────────────────
const OUTPUT = "C:/Users/张琳/Desktop/Uniguard_Demo技术实现方案_v2.docx";
Packer.toBuffer(doc).then((buffer) => {
  fs.writeFileSync(OUTPUT, buffer);
  console.log("Document generated: " + OUTPUT);
  console.log("Size: " + (buffer.length / 1024 / 1024).toFixed(2) + " MB");
});
