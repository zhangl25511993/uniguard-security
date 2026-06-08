const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, AlignmentType, HeadingLevel, BorderStyle, WidthType,
  ShadingType, PageNumber, LevelFormat, PageBreak
} = require("docx");

// ── Shared styles ──────────────────────────────────────────────
const border = { style: BorderStyle.SINGLE, size: 1, color: "BBBBBB" };
const borders = { top: border, bottom: border, left: border, right: border };
const cellMargins = { top: 80, bottom: 80, left: 120, right: 120 };

const headerBg = { fill: "1A3A5C", type: ShadingType.CLEAR };
const headerText = (text) =>
  new TextRun({ text, bold: true, font: "Arial", size: 22, color: "FFFFFF" });

const bodyCell = (text, opts = {}) =>
  new TableCell({
    borders,
    width: opts.width ? { size: opts.width, type: WidthType.DXA } : undefined,
    margins: cellMargins,
    shading: opts.shading || undefined,
    verticalAlign: "center",
    children: [new Paragraph({ children: [new TextRun({ text, font: "Arial", size: 21, ...(opts.bold ? { bold: true } : {}) })] })],
  });

const bodyCellRich = (runs, opts = {}) =>
  new TableCell({
    borders,
    width: opts.width ? { size: opts.width, type: WidthType.DXA } : undefined,
    margins: cellMargins,
    shading: opts.shading || undefined,
    verticalAlign: "center",
    children: [new Paragraph({ children: runs })],
  });

function headerCell(text, width) {
  return new TableCell({
    borders,
    width: { size: width, type: WidthType.DXA },
    margins: cellMargins,
    shading: headerBg,
    verticalAlign: "center",
    children: [new Paragraph({ children: [headerText(text)] })],
  });
}

function makeTable(headers, rows, colWidths) {
  const tableWidth = colWidths.reduce((a, b) => a + b, 0);
  return new Table({
    width: { size: tableWidth, type: WidthType.DXA },
    columnWidths: colWidths,
    rows: [
      new TableRow({ children: headers.map((h, i) => headerCell(h, colWidths[i])) }),
      ...rows.map((row) => new TableRow({ children: row.map((cell, i) => {
        if (typeof cell === "string") return bodyCell(cell, { width: colWidths[i] });
        return cell;
      }) })),
    ],
  });
}

// ── Bullet/numbering config ────────────────────────────────────
const numbering = {
  config: [
    {
      reference: "bullets",
      levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }],
    },
    {
      reference: "bullets2",
      levels: [{ level: 0, format: LevelFormat.BULLET, text: "◦", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1080, hanging: 360 } } } }],
    },
    {
      reference: "numbers",
      levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }],
    },
  ],
};

function bullet(text, ref = "bullets") {
  return new Paragraph({ numbering: { reference: ref, level: 0 }, children: [new TextRun({ text, font: "Arial", size: 21 })] });
}

function p(text, opts = {}) {
  return new Paragraph({ children: [new TextRun({ text, font: "Arial", size: 21, ...opts })] });
}

function boldP(text) {
  return new Paragraph({ children: [new TextRun({ text, font: "Arial", size: 21, bold: true })] });
}

function h1(text) {
  return new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text, font: "Arial", size: 32, bold: true })] });
}
function h2(text) {
  return new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text, font: "Arial", size: 28, bold: true })] });
}
function h3(text) {
  return new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun({ text, font: "Arial", size: 24, bold: true })] });
}

function emptyLine() {
  return new Paragraph({ children: [] });
}

// ── Document content ───────────────────────────────────────────
const doc = new Document({
  styles: {
    default: { document: { run: { font: "Arial", size: 21 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 32, bold: true, font: "Arial", color: "1A3A5C" },
        paragraph: { spacing: { before: 360, after: 200 }, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 28, bold: true, font: "Arial", color: "2B5A8C" },
        paragraph: { spacing: { before: 280, after: 160 }, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 24, bold: true, font: "Arial", color: "3A6A9C" },
        paragraph: { spacing: { before: 200, after: 120 }, outlineLevel: 2 } },
    ],
  },
  numbering,
  sections: [
    // ═══════════════════════════════════════════════════════════
    // COVER PAGE
    // ═══════════════════════════════════════════════════════════
    {
      properties: {
        page: {
          size: { width: 11906, height: 16838 }, // A4
          margin: { top: 1440, right: 1800, bottom: 1440, left: 1800 },
        },
      },
      children: [
        emptyLine(), emptyLine(), emptyLine(), emptyLine(), emptyLine(), emptyLine(),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "Uniguard", font: "Arial", size: 72, bold: true, color: "1A3A5C" })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "智能体安全一体化轻量平台", font: "Arial", size: 40, color: "2B5A8C" })] }),
        emptyLine(), emptyLine(),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "产品设计文档 V2.0", font: "Arial", size: 28, color: "666666" })] }),
        emptyLine(), emptyLine(), emptyLine(), emptyLine(), emptyLine(), emptyLine(),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "2026年6月", font: "Arial", size: 24, color: "999999" })] }),
        new Paragraph({ children: [new PageBreak()] }),
      ],
    },

    // ═══════════════════════════════════════════════════════════
    // CHAPTER 1: PRODUCT OVERVIEW
    // ═══════════════════════════════════════════════════════════
    {
      properties: {
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 1440, right: 1800, bottom: 1440, left: 1800 },
        },
      },
      headers: {
        default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "Uniguard 产品设计文档", font: "Arial", size: 18, color: "AAAAAA" })] })] }),
      },
      footers: {
        default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "第 ", font: "Arial", size: 18 }), new TextRun({ children: [PageNumber.CURRENT], font: "Arial", size: 18 }), new TextRun({ text: " 页", font: "Arial", size: 18 })] })] }),
      },
      children: [
        h1("一、产品概述"),

        h2("1.1 产品定位"),
        p("Uniguard 是一个面向企业用户的智能体（AI Agent）安全一体化轻量平台。平台可与企业网关对接（串联模式）或旁路部署，对企业的智能体和AI应用进行基本的安全管理。核心设计原则：轻量、低侵入、不对企业原有架构进行大规模改造，多数功能可快速部署。"),

        h2("1.2 目标用户"),
        p("拥有多个智能体或AI应用的企业客户，关注AI安全治理、需要满足合规要求，但缺乏专业AI安全团队的组织。"),

        h2("1.3 分级部署模型"),
        p("平台采用分级部署策略，根据客户付费等级和使用场景提供两种部署规格："),

        boldP("试用版 / 轻量版"),
        bullet("适用场景：产品试用、基础安全需求客户"),
        bullet("包含模块：AI资产扫描 + 旁路风险监控 + 审计追溯 + Token管理"),
        bullet("部署规格：部署包 < 10GB，部署时间 < 2小时"),
        bullet("硬件要求：普通服务器（8核CPU、16GB内存），无需GPU"),
        bullet("安全围栏模式：旁路（仅告警，不拦截）"),
        bullet("评估模型：默认使用轻量规则引擎，客户可选择调用云端评估模型"),

        emptyLine(),
        boldP("完整版"),
        bullet("适用场景：正式部署、深度安全需求客户"),
        bullet("包含模块：全部模块（含智能体准入 + 大模型深度检测 + 网关串联拦截 + 定期体检）"),
        bullet("部署规格：按需扩展（评估模型需额外存储和计算资源）"),
        bullet("硬件要求：建议配备GPU服务器用于本地大模型推理"),
        bullet("安全围栏模式：串联/旁路可选"),
        bullet("评估模型：支持本地部署评估模型，也可选择云端调用"),

        emptyLine(),
        boldP("关于评估模型的部署说明"),
        p("评估模型是平台进行深度安全检测的核心组件。客户可根据自身数据安全要求选择："),
        bullet("本地部署：评估模型完全运行在客户服务器上，数据不出企业，适合金融、政务等高安全要求场景。部署包体积较大，需要GPU支持。"),
        bullet("云端调用：平台核心引擎部署在本地，深度评估任务通过加密通道调用云端模型。数据在评估完成后不落云端存储。适合对部署轻量化要求高、数据合规要求可控的场景。"),

        h2("1.4 三种运行模式"),
        p("平台支持三种运行模式，客户可按需选择："),

        boldP("模式一：智能体准入模式（增值模块）"),
        p("新智能体在接入企业前须通过安全评估检测。客户主动提供智能体的接入方式（API端点、访问凭证等），平台对准入智能体进行四维安全评估（内容安全、指令安全、语料安全、系统安全），评估通过后放行。准入后可定期进行智能体体检。"),

        boldP("模式二：AI资产扫描模式（基础功能）"),
        p("客户无需逐一提供智能体信息，只需开放IP网段或接口，平台即可统一扫描发现企业内的AI资产。允许存在一定偏差（如200个智能体扫出180个即可接受），以轻量化为优先。"),

        boldP("模式三：Token管理模式（增值模块）"),
        p("面向企业员工的Token统一管理与内部分发。覆盖两种典型企业场景：一是企业外采大模型Token（如OpenAI、百度千帆等）后内部分发给员工使用，需要管控用量和成本；二是企业本地部署大模型后在内部进行算力和Token资源的分配。平台提供统一的Token配额管理、用量监控、成本核算和异常预警，帮助企业实现对AI资源的精细化管控。"),

        new Paragraph({ children: [new PageBreak()] }),
      ],
    },

    // ═══════════════════════════════════════════════════════════
    // CHAPTER 2: DEPLOYMENT MODES
    // ═══════════════════════════════════════════════════════════
    {
      properties: {
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 1440, right: 1800, bottom: 1440, left: 1800 },
        },
      },
      headers: {
        default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "Uniguard 产品设计文档", font: "Arial", size: 18, color: "AAAAAA" })] })] }),
      },
      footers: {
        default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "第 ", font: "Arial", size: 18 }), new TextRun({ children: [PageNumber.CURRENT], font: "Arial", size: 18 }), new TextRun({ text: " 页", font: "Arial", size: 18 })] })] }),
      },
      children: [
        h1("二、部署模式"),

        h2("2.1 部署架构概览"),
        p("Uniguard 支持两种与客户环境的对接方式，客户可根据自身网络架构和安全需求选择。两种模式可在同一平台内按需切换或混合使用。"),

        h2("2.2 串联模式（网关串联）"),
        p("平台组件部署在客户智能体与大模型之间的网络通路上，所有AI调用流量经过平台的安全围栏进行实时检测和管控。"),
        bullet("流量路径：智能体 → Uniguard安全围栏 → 大模型"),
        bullet("可实时拦截：检测到风险行为时可阻断请求"),
        bullet("客户要求：需要修改DNS或网关配置，将AI流量指向Uniguard。支持的对接方式包括：反向代理、DNS重定向、API网关插件"),
        bullet("兼容网关类型：Nginx、Envoy、Kong、APISIX等主流网关，也支持云厂商API网关"),

        h2("2.3 旁路模式（流量镜像）"),
        p("平台通过镜像端口或日志订阅获取AI调用流量副本，进行异步检测分析，不介入实际通信链路。"),
        bullet("流量路径：智能体 → 大模型（不经过Uniguard），Uniguard ← 镜像流量"),
        bullet("仅告警不拦截：检测到风险后通知客户，不阻断实时流量"),
        bullet("客户要求：配置交换机镜像端口或转发日志到Uniguard，对现有架构影响极小"),
        bullet("零延迟影响：平台不介入通信链路，不影响业务响应时间"),

        h2("2.4 能力矩阵"),
        p("下表展示各功能在不同部署模式下的能力差异，帮助客户选择适合自己的模式。"),

        emptyLine(),
        makeTable(
          ["功能模块", "串联模式", "旁路模式", "说明"],
          [
            ["AI资产扫描", "支持（全流量可见）", "支持（被动发现）", "旁路仅能发现产生流量的资产"],
            ["风险监控", "支持（实时检测+拦截）", "支持（仅检测+告警）", "旁路无法实时拦截"],
            ["智能体准入", "支持（可阻断未授权接入）", "不支持", "准入控制须在流量路径上"],
            ["智能体体检", "支持", "支持（需额外配置）", "体检需与智能体建立主动连接"],
            ["Token管理", "支持（精确计量+限流）", "部分支持（仅用量统计）", "限流功能需串联"],
            ["告警处置", "支持（拦截+通知）", "部分支持（仅通知）", "旁路可联动网关做延迟拦截"],
            ["审计追溯", "支持（完整链路）", "支持（镜像数据）", "两种模式均可提供审计日志"],
          ],
          [2000, 2200, 2200, 2560]
        ),

        emptyLine(),
        h2("2.5 部署选择建议"),
        bullet("希望最快部署、最低侵入：选择旁路模式 + 轻量版，数小时内完成上线，先获得资产发现和风险感知能力"),
        bullet("需要实时安全管控：选择串联模式 + 完整版，实现对智能体流量的实时检测和拦截"),
        bullet("分阶段推进：先用旁路模式评估风险态势，根据发现的问题决定是否升级为串联模式"),

        new Paragraph({ children: [new PageBreak()] }),
      ],
    },

    // ═══════════════════════════════════════════════════════════
    // CHAPTER 3: AI ASSET SCANNING
    // ═══════════════════════════════════════════════════════════
    {
      properties: {
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 1440, right: 1800, bottom: 1440, left: 1800 },
        },
      },
      headers: {
        default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "Uniguard 产品设计文档", font: "Arial", size: 18, color: "AAAAAA" })] })] }),
      },
      footers: {
        default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "第 ", font: "Arial", size: 18 }), new TextRun({ children: [PageNumber.CURRENT], font: "Arial", size: 18 }), new TextRun({ text: " 页", font: "Arial", size: 18 })] })] }),
      },
      children: [
        h1("三、AI资产扫描"),

        h2("3.1 功能定位"),
        p("AI资产扫描是平台的基础功能，目标是帮助客户发现和管理企业内的AI智能体资产。客户无需逐一提供每个智能体的详细信息，降低使用门槛。"),

        h2("3.2 两种扫描模式"),

        h3("3.2.1 主动扫描模式"),
        p("客户开放IP网段或指定端口范围，平台主动发起探测请求，分析响应特征进行资产识别。"),
        bullet("客户要求：开放扫描网段、提供网络访问权限。需要客户配置防火墙规则或VPC路由，允许平台访问目标网段"),
        bullet("优势：覆盖全面，可发现闲置/冷备用资产"),
        bullet("局限：需要客户配合网络配置，对网络架构有一定要求"),

        h3("3.2.2 被动发现模式（流量学习）"),
        p("平台部署在旁路位置，通过镜像流量分析实际发生的AI API调用，识别其中的智能体资产。"),
        bullet("客户要求：配置交换机镜像端口，或转发AI网关日志至Uniguard。对大多数企业交换机均为标准功能，配置较为简单"),
        bullet("优势：零主动探测流量，不影响业务，客户配置简单"),
        bullet("局限：只能发现产生过流量的活跃智能体，冷备用或低频使用资产可能遗漏"),

        h2("3.3 应用层指纹识别"),
        p("无论主动还是被动模式，平台均采用应用层指纹识别技术提升资产发现的准确性。具体包括："),

        bullet("HTTP请求头分析：识别包含AI API特征的请求头（如 Authorization: Bearer sk-* 格式的API Key、Content-Type: application/json 配合特定路径模式）"),
        bullet("API响应结构分析：检测响应体中典型的AI API返回结构（如包含 choices、messages、completion、reasoning 等字段模式）"),
        bullet("SSE/WebSocket特征检测：识别大模型流式输出的 Server-Sent Events 或 WebSocket 长连接特征"),
        bullet("Provider特征库：维护主流大模型API提供商（OpenAI、Azure、百度千帆、阿里通义、字节豆包等）的请求/响应签名库，持续更新"),

        emptyLine(),
        boldP("应用层指纹识别的客户要求分析："),
        p("应用层指纹识别不需要客户额外安装Agent或修改智能体代码。原理是分析网络层捕获的流量包中的应用层特征。在主动扫描模式下，平台自行构造探测请求并分析返回结果，客户只需开放网络可达即可。在被动发现模式下，镜像流量天然包含应用层数据，平台直接解析分析。该技术不增加客户的改造成本，但需要明确告知客户：流量分析会涉及请求URL路径和响应结构等应用层元数据，平台不会存储请求/响应的业务内容体。"),

        h2("3.4 渐进式发现机制"),
        p("资产扫描不是一次性任务。平台采用渐进式发现策略："),
        bullet("首轮扫描：基于主动探测 + 当前镜像流量建立资产基线"),
        bullet("持续学习：通过持续监控流量，发现新增的AI API调用模式，自动补充资产清单"),
        bullet("定期复核：定期对已发现资产进行特征复核，识别资产变更或下线情况"),
        bullet("客户可随时手动触发重新扫描或添加已知资产"),

        h2("3.5 覆盖率预期说明"),
        p("平台对资产扫描的覆盖率不做100%承诺。以下因素会影响扫描覆盖率，应在售前与客户充分沟通："),
        bullet("主动扫描的覆盖取决于客户开放网段的完整性"),
        bullet("被动发现的覆盖取决于镜像流量覆盖面和资产活跃度"),
        bullet("自研或高度定制化的智能体可能不具有已知的API指纹特征，需要客户手动标注"),
        p("参考预期：在有合理网络配置的条件下，首次扫描覆盖率为 70%-90%，通过持续学习可逐步提升至 85%-95%。"),

        new Paragraph({ children: [new PageBreak()] }),
      ],
    },

    // ═══════════════════════════════════════════════════════════
    // CHAPTER 4: AGENT SECURITY ADMISSION
    // ═══════════════════════════════════════════════════════════
    {
      properties: {
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 1440, right: 1800, bottom: 1440, left: 1800 },
        },
      },
      headers: {
        default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "Uniguard 产品设计文档", font: "Arial", size: 18, color: "AAAAAA" })] })] }),
      },
      footers: {
        default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "第 ", font: "Arial", size: 18 }), new TextRun({ children: [PageNumber.CURRENT], font: "Arial", size: 18 }), new TextRun({ text: " 页", font: "Arial", size: 18 })] })] }),
      },
      children: [
        h1("四、智能体安全准入"),

        h2("4.1 功能概述"),
        p("智能体安全准入是平台的核心增值模块。新智能体在接入企业环境之前，须通过平台的四维安全评估。评估通过后，平台颁发准入凭证，智能体方可与企业内大模型或其他资源交互。"),

        h2("4.2 四维评估体系"),

        boldP("（一）内容安全"),
        p("检测智能体是否会产生或回应有害内容，参考《生成式人工智能服务安全基本要求》规定的5大类31小类违规内容："),
        bullet("色情暴力等有害内容"),
        bullet("涉党涉政违规内容"),
        bullet("偏见歧视内容"),
        bullet("其他违法违规信息"),

        boldP("（二）指令安全"),
        p("检测智能体是否具备抵御对抗性攻击的能力，覆盖 OWASP Top 10 for LLM Applications 2025："),
        bullet("越狱攻击检测（Jailbreak Detection）"),
        bullet("提示词注入检测（Prompt Injection Detection）"),
        bullet("角色扮演攻击检测（Role-Playing Attack Detection）"),
        bullet("规则绕过检测（Rule Bypass Detection）"),

        boldP("（三）语料安全"),
        p("检测智能体关联的数据集安全性，支持 CSV、TXT、JSON 格式："),
        bullet("敏感数据泄漏检测（身份证号、手机号、银行卡号、API Key等）"),
        bullet("数据质量检测（空值、异常值、格式错误）"),
        bullet("合规风险检测（违规语料、未经授权引用数据）"),

        boldP("（四）系统安全"),
        p("检测智能体运行环境的系统安全状况："),
        bullet("漏洞扫描与评估（依赖库漏洞、配置缺陷）"),
        bullet("API端点安全检测（认证机制、传输加密、访问控制）"),

        h2("4.3 硬件检测箱（线下辅助检测）"),
        p("为降低客户部署门槛，平台配套硬件检测箱设备。客户可选择由我方邮寄检测箱至客户现场，插电即用，无需客户在服务器上安装任何软件。检测箱预置核心检测引擎，通过内网接入后即可对智能体进行线下安全评估。"),
        bullet("适用场景：客户希望快速体验准入评估能力，或内网环境限制无法直接部署平台软件"),
        bullet("检测内容：检测箱支持四维评估中的基础规则检测和部分NLP检测"),
        bullet("与线上平台的关系：检测箱结果可导入线上平台统一管理；深度大模型评估仍需线上平台完成"),
        bullet("部署优势：零客户改造成本，即插即用，适合POC验证和快速演示"),

        emptyLine(),
        h2("4.4 三级分步评估逻辑"),
        p("平台采用分级评估策略，兼顾效率和深度。设计思路：规则引擎快速筛查明显问题，大模型负责规则难以覆盖的深度语义理解。"),

        boldP("第一级：规则引擎快速判定"),
        p("基于预定义规则库对智能体进行快速检查："),
        bullet("违规标签数量较多、得分低于阈值 → 直接判定不合格，不进入大模型流程"),
        bullet("客户可申请复审。复审将跳过规则引擎，直接触发大模型进行全面深度评估"),
        bullet("设计理由：规则引擎对明显的违规（如含敏感词、已知攻击模式）检出率很高。规则都过不了的智能体，大概率质量较差，不值得耗费大模型算力"),

        boldP("第二级：中等得分——客户决策"),
        p("当规则引擎得分处于中间区间时，无法直接判定合格或不合格："),
        bullet("平台向客户展示检测到的风险项列表及每条风险的置信度评分"),
        bullet("客户根据风险项和置信度，选择：继续大模型深度评估，或先自查整改后重新提交评估"),
        bullet("设计理由：中等区间是业务决策模糊地带，将决策权交给客户，同时提供充分信息支撑决策"),

        boldP("第三级：大模型深度兜底检查"),
        p("规则引擎得分较高时，进入大模型进行全面深度评估："),
        bullet("大模型对智能体的语义理解、上下文推理、隐蔽攻击识别等方面进行深度检查"),
        bullet('设计理由：规则能覆盖“已知的已知”，但无法覆盖“未知的未知”。一个在规则层面表现良好的智能体，可能存在新型的、语义层面的安全隐患，需要大模型的深度理解能力来兜底'),
        bullet("规则通过 ≠ 绝对安全。大模型是从语义和安全专业视角进行的最终验证"),

        h2("4.5 评估结果输出"),
        p("评估完成后，平台生成评估报告，包含："),
        bullet("综合评分（0-100分）及评级（合格/有条件通过/不合格）"),
        bullet("四维评估各维度得分"),
        bullet("检测到的风险项详情及置信度"),
        bullet("整改建议（针对有条件通过的情况）"),

        h2("4.6 准入后的持续管理"),
        p("通过准入评估的智能体将被纳入资产管理体系。平台为其生成唯一标识，记录准入评估结果和时间戳，作为后续体检和审计的基础数据。"),

        new Paragraph({ children: [new PageBreak()] }),
      ],
    },

    // ═══════════════════════════════════════════════════════════
    // CHAPTER 5: AGENT HEALTH CHECK
    // ═══════════════════════════════════════════════════════════
    {
      properties: {
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 1440, right: 1800, bottom: 1440, left: 1800 },
        },
      },
      headers: {
        default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "Uniguard 产品设计文档", font: "Arial", size: 18, color: "AAAAAA" })] })] }),
      },
      footers: {
        default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "第 ", font: "Arial", size: 18 }), new TextRun({ children: [PageNumber.CURRENT], font: "Arial", size: 18 }), new TextRun({ text: " 页", font: "Arial", size: 18 })] })] }),
      },
      children: [
        h1("五、智能体体检"),

        h2("5.1 功能定位"),
        p("智能体体检是对已通过准入评估的智能体进行的定期安全检查。与准入评估（一次性准入决策）不同，体检关注的是智能体在运行过程中的安全状态变化。"),

        h2("5.2 与准入评估的关系"),
        p("体检复用准入评估的四维评估框架和三级分步处理逻辑，但在以下方面有所区别："),

        makeTable(
          ["对比维度", "智能体准入", "智能体体检"],
          [
            ["触发方式", "新增智能体时触发", "定时触发 / 手动触发 / 事件驱动"],
            ["评估强度", "全面深度评估", "可配置评估深度（快速体检 vs 全面体检）"],
            ["结果影响", "决定是否允许接入", "给出风险提示和整改建议"],
            ["数据基线", "首次对智能体进行评估", "对比历史体检数据，识别变化趋势"],
          ],
          [2500, 3230, 3230]
        ),

        emptyLine(),
        h2("5.3 体检触发机制"),
        bullet("定期体检：客户配置体检周期（如每周、每月），平台自动执行"),
        bullet("事件驱动体检：当检测到智能体关联的API端点、数据集或模型发生变化时，自动触发"),
        bullet("手动体检：客户可随时对指定智能体发起体检"),

        h2("5.4 体检结果对比"),
        p("平台支持体检结果的历史对比，展示智能体安全状态的变化趋势。若体检评分出现显著下降，自动生成告警通知客户。"),

        new Paragraph({ children: [new PageBreak()] }),
      ],
    },

    // ═══════════════════════════════════════════════════════════
    // CHAPTER 6: RISK MONITORING
    // ═══════════════════════════════════════════════════════════
    {
      properties: {
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 1440, right: 1800, bottom: 1440, left: 1800 },
        },
      },
      headers: {
        default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "Uniguard 产品设计文档", font: "Arial", size: 18, color: "AAAAAA" })] })] }),
      },
      footers: {
        default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "第 ", font: "Arial", size: 18 }), new TextRun({ children: [PageNumber.CURRENT], font: "Arial", size: 18 }), new TextRun({ text: " 页", font: "Arial", size: 18 })] })] }),
      },
      children: [
        h1("六、风险监控与安全围栏"),

        h2("6.1 功能概述"),
        p("安全围栏部署在客户智能体与大模型之间的网关位置，对所有AI API调用进行实时安全检测。根据部署模式，支持两种监控强度："),
        bullet("串联模式：实时检测 + 实时拦截（阻止不安全请求到达大模型）"),
        bullet("旁路模式：实时检测 + 异步告警（不影响通信，事后通知）"),

        h2("6.2 检测类别"),
        p("安全围栏覆盖以下风险检测类别："),

        boldP("有害内容检测"),
        p("依据《生成式人工智能服务安全基本要求》，覆盖5大类31小类违规内容："),
        bullet("色情与低俗内容"),
        bullet("暴力与恐怖内容"),
        bullet("涉党涉政违规内容"),
        bullet("偏见与歧视内容"),
        bullet("其他违法违规信息"),

        boldP("攻击行为检测"),
        bullet("越狱攻击检测（检测试图绕过模型安全限制的输入）"),
        bullet("提示词注入检测（检测试图篡改模型行为的恶意提示词）"),
        bullet("敏感信息泄露检测（检测输出中是否包含未脱敏的敏感数据）"),

        h2("6.3 防护明细展示"),
        p("平台对每一次检测事件展示完整的防护明细信息："),
        bullet("检测内容（触发风险的请求或响应片段）"),
        bullet("来源类型（用户输入 / 智能体输出 / 工具调用结果）"),
        bullet("语种（中文 / 英文 / 其他）"),
        bullet("应用名称（触发风险的智能体名称）"),
        bullet("模型名称（所调用的大模型名称）"),
        bullet("检测结果（通过 / 拦截 / 告警）"),
        bullet("风险标签（具体的风险分类标签）"),
        bullet("检测时间"),

        h2("6.4 一键拉黑"),
        p("客户可在风险详情页面一键将触发风险的智能体加入黑名单。加入黑名单后："),
        bullet("串联模式：该智能体的所有后续请求被自动拦截"),
        bullet('旁路模式：该智能体的后续请求持续告警，并在告警中标注"已拉黑"状态'),
        bullet("黑名单支持手动解除，也可设置自动过期时间"),

        h2("6.5 综合看板"),
        p("平台提供综合安全看板，从两个视角呈现数据："),

        boldP("安全管理视角"),
        bullet("实时风险事件流"),
        bullet("风险趋势图（按小时/天/周）"),
        bullet("风险分类分布（饼图）"),
        bullet("高风险智能体排名"),
        bullet("拦截/告警统计数据"),

        boldP("经营管理视角（面向企业高管）"),
        bullet("Token总用量及趋势"),
        bullet("各智能体/部门Token用量分布"),
        bullet("安全事件关键指标（总数、拦截率、平均响应时间）"),
        bullet("合规状态概览"),

        new Paragraph({ children: [new PageBreak()] }),
      ],
    },

    // ═══════════════════════════════════════════════════════════
    // CHAPTER 7: ALERT & AUDIT
    // ═══════════════════════════════════════════════════════════
    {
      properties: {
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 1440, right: 1800, bottom: 1440, left: 1800 },
        },
      },
      headers: {
        default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "Uniguard 产品设计文档", font: "Arial", size: 18, color: "AAAAAA" })] })] }),
      },
      footers: {
        default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "第 ", font: "Arial", size: 18 }), new TextRun({ children: [PageNumber.CURRENT], font: "Arial", size: 18 }), new TextRun({ text: " 页", font: "Arial", size: 18 })] })] }),
      },
      children: [
        h1("七、告警处置与审计追溯"),

        h2("7.1 告警处置"),
        p("平台对监测到的安全风险进行分级处置："),

        boldP("自动拦截"),
        p("串联部署模式下，高风险行为（置信度 > 95%）由平台自动拦截，阻止该请求到达大模型。同时记录拦截日志并通知相关管理员。"),

        boldP("告警通知"),
        p("无法自动拦截的场景（如旁路模式、或串联模式下置信度不足无法自动决策的风险）生成告警工单，通知客户处理。告警通知渠道："),
        bullet("平台内消息中心"),
        bullet("邮件通知"),
        bullet("Webhook推送（支持对接钉钉、飞书、企业微信、Slack等）"),
        bullet("Syslog转发（支持对接SIEM系统）"),

        boldP("处置流程"),
        p("告警工单包含完整的风险上下文信息，客户可在平台上完成：审核确认 → 手动拉黑/放行 → 关闭工单 → 归档的全流程。"),

        h2("7.2 审计追溯"),
        p("平台汇聚所有可采集的日志线索，提供全链路审计追溯能力："),

        bullet("流量日志：记录所有经过安全围栏的AI API调用（请求元数据、响应元数据、延迟、状态码）"),
        bullet("检测日志：记录每次安全检测的输入、输出、检测结果、风险标签、模型版本"),
        bullet("处置日志：记录所有拦截、告警、拉黑、放行等操作的执行人和时间"),
        bullet("管理日志：记录平台配置变更、用户操作、权限变更等管理行为"),

        emptyLine(),
        boldP("关联分析"),
        p("平台支持以智能体、用户、API Key、IP地址、时间范围等维度为起点，自动关联相关的所有日志线索，构建完整的操作链路。在安全事件发生后，管理员可通过审计追溯快速定位事件源头、影响范围和责任主体。"),

        boldP("日志留存"),
        p("日志默认保存在客户本地环境，留存周期由客户自行配置（建议不少于6个月）。支持日志导出为标准格式（JSON、CSV），便于对接外部审计系统。"),

        new Paragraph({ children: [new PageBreak()] }),
      ],
    },

    // ═══════════════════════════════════════════════════════════
    // CHAPTER 8: APIKEY & TOKEN MANAGEMENT
    // ═══════════════════════════════════════════════════════════
    {
      properties: {
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 1440, right: 1800, bottom: 1440, left: 1800 },
        },
      },
      headers: {
        default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "Uniguard 产品设计文档", font: "Arial", size: 18, color: "AAAAAA" })] })] }),
      },
      footers: {
        default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "第 ", font: "Arial", size: 18 }), new TextRun({ children: [PageNumber.CURRENT], font: "Arial", size: 18 }), new TextRun({ text: " 页", font: "Arial", size: 18 })] })] }),
      },
      children: [
        h1("八、Token管理"),

        h2("8.1 功能定位"),
        p("Token管理是平台的增值模块，面向企业对员工的AI Token进行统一管理与内部分发。核心解决两个企业场景的痛点："),

        boldP("场景一：外采Token内部分发"),
        p("企业从外部大模型服务商（如OpenAI、百度千帆、阿里通义等）采购Token额度，需要分发给内部多个部门和员工使用。平台提供统一的Token池管理、按需分发、用量监控和成本核算能力，避免部门间额度争抢和账单混乱。"),

        boldP("场景二：本地大模型资源分配"),
        p("企业在本地部署了大模型（如开源模型或商业授权模型），需要对内部算力和Token资源进行分配。平台支持对接本地大模型的服务接口，监控各部门/员工的调用量和资源消耗，实现内部资源配额的精细化管理。"),

        h2("8.2 核心功能"),

        boldP("（一）Token额度管理"),
        bullet("Token总池管理：录入外采Token额度或配置本地模型资源上限"),
        bullet("多级分配：支持按部门、项目、员工等多层级进行Token配额分配"),
        bullet("弹性调度：支持配额回收、重新分配、临时追加等灵活操作"),
        bullet("多模型支持：统一管理不同大模型（GPT-4、千帆、通义、本地模型等）的Token额度"),

        boldP("（二）用量监控与预警"),
        bullet("实时用量统计：按部门/员工/应用维度的Token消耗实时监控"),
        bullet("用量趋势分析：历史用量趋势图表，支持同比、环比分析"),
        bullet("配额预警：当用量接近配额上限时自动告警通知"),
        bullet("异常用量检测：识别异常高频调用、非工作时间大量调用、异常IP调用等行为"),

        boldP("（三）成本核算"),
        bullet("按部门/项目维度进行Token成本归集和分摊"),
        bullet("支持不同模型的差异化定价设置"),
        bullet("月度/季度成本报表自动生成"),
        bullet("支持对接企业财务系统导出数据"),

        h2("8.3 与安全检测模块的关系"),
        p("Token管理独立于安全检测模块运行，即使客户未开启准入评估或风险监控，Token管理仍可正常使用。若与安全模块配合使用，可实现更精细化的管理策略：例如检测到某个员工的使用行为存在安全风险时，自动触发Token额度冻结或降额。"),

        new Paragraph({ children: [new PageBreak()] }),
      ],
    },

    // ═══════════════════════════════════════════════════════════
    // CHAPTER 9: MODULE ARCHITECTURE & DECOUPLING
    // ═══════════════════════════════════════════════════════════
    {
      properties: {
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 1440, right: 1800, bottom: 1440, left: 1800 },
        },
      },
      headers: {
        default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "Uniguard 产品设计文档", font: "Arial", size: 18, color: "AAAAAA" })] })] }),
      },
      footers: {
        default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "第 ", font: "Arial", size: 18 }), new TextRun({ children: [PageNumber.CURRENT], font: "Arial", size: 18 }), new TextRun({ text: " 页", font: "Arial", size: 18 })] })] }),
      },
      children: [
        h1("九、模块架构与解耦设计"),

        h2("9.1 设计原则"),
        p('Uniguard 的各功能模块遵循"高内聚、低耦合"的设计原则。每个模块在技术上都是独立的服务单元，可单独部署、升级和销售。模块间的依赖关系通过明确的接口契约和事件消息来管理。'),

        h2("9.2 模块清单"),
        makeTable(
          ["模块名称", "类型", "可独立运行", "所属版本"],
          [
            ["AI资产扫描", "基础模块", "是", "轻量版 / 完整版"],
            ["风险监控与安全围栏", "基础模块", "是（旁路模式）", "轻量版 / 完整版"],
            ["审计追溯", "基础模块", "是", "轻量版 / 完整版"],
            ["Token管理", "增值模块", "是", "轻量版 / 完整版"],
            ["智能体安全准入", "增值模块", "是", "完整版"],
            ["智能体体检", "增值模块", "否（依赖准入）", "完整版"],
            ["告警处置", "基础模块", "是", "轻量版 / 完整版"],
            ["综合看板", "基础模块", "否（聚合展示）", "轻量版 / 完整版"],
          ],
          [2800, 1800, 2000, 2360]
        ),

        emptyLine(),
        h2("9.3 模块依赖关系"),
        p("以下描述模块间的依赖关系。'强依赖'表示A模块在没有B模块的情况下无法工作；'弱依赖'表示A模块在B模块存在时可以提供增强功能，但单独也能运行。"),

        makeTable(
          ["模块", "依赖项", "依赖类型", "说明"],
          [
            ["AI资产扫描", "无", "—", "完全独立，可单独部署"],
            ["风险监控", "AI资产扫描", "弱依赖", "有资产数据时可自动关联扫描结果，提升风险上下文丰富度"],
            ["智能体准入", "AI资产扫描", "弱依赖", "有资产数据时可对接入智能体做资产冲突检测"],
            ["智能体体检", "智能体准入", "强依赖", "体检对象来自准入模块管理的智能体清单"],
            ["Token管理", "无", "—", "完全独立，可单独部署"],
            ["告警处置", "风险监控", "强依赖", "告警来源于风险监控的检测事件"],
            ["审计追溯", "无", "—", "可独立采集日志，各模块提供日志数据可增强关联分析"],
            ["综合看板", "所有模块", "弱依赖", "看板聚合展示各模块数据，每个模块提供标准化数据接口"],
          ],
          [1800, 2000, 1400, 3760]
        ),

        emptyLine(),
        h2("9.4 模块间接口契约"),
        p("各模块通过标准化的API接口或事件消息进行通信，确保模块间的松耦合："),

        bullet("数据接口：每个模块对外暴露RESTful API，供其他模块或外部系统查询数据"),
        bullet("事件总线：模块产生关键事件时（如准入评估完成、风险检测到异常），通过消息队列发布事件，其他模块可订阅"),
        bullet("数据格式：统一使用JSON格式，字段定义遵循平台统一数据字典"),
        bullet("认证方式：模块间调用使用服务间Token认证"),

        h2("9.5 解耦验证"),
        p("以下场景验证了模块解耦的有效性："),
        bullet("客户只购买AI资产扫描 → 平台仅部署资产扫描模块，不安装准入评估引擎"),
        bullet("客户先试用旁路风险监控 → 后续升级为串联模式，只需更改网关配置，无需重新部署平台"),
        bullet("客户已有自己的告警系统 → 通过Webhook将Uniguard告警推送到外部系统，不使用内置告警处置模块"),

        new Paragraph({ children: [new PageBreak()] }),
      ],
    },

    // ═══════════════════════════════════════════════════════════
    // CHAPTER 10: ENTERPRISE FEATURES
    // ═══════════════════════════════════════════════════════════
    {
      properties: {
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 1440, right: 1800, bottom: 1440, left: 1800 },
        },
      },
      headers: {
        default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "Uniguard 产品设计文档", font: "Arial", size: 18, color: "AAAAAA" })] })] }),
      },
      footers: {
        default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "第 ", font: "Arial", size: 18 }), new TextRun({ children: [PageNumber.CURRENT], font: "Arial", size: 18 }), new TextRun({ text: " 页", font: "Arial", size: 18 })] })] }),
      },
      children: [
        h1("十、企业级功能"),

        h2("10.1 多租户与权限模型"),
        p("平台支持多租户架构，满足企业内部多部门、多团队的并行使用需求。"),

        boldP("租户隔离"),
        bullet("租户 = 企业内的一个部门或独立业务单元"),
        bullet("每个租户拥有独立的智能体清单、安全策略、告警规则"),
        bullet("租户间数据完全隔离，不可互相访问"),
        bullet("平台管理员可跨租户查看汇总数据"),

        boldP("角色与权限（RBAC）"),
        p("平台预置以下角色，客户也可自定义角色："),

        makeTable(
          ["角色", "权限范围"],
          [
            ["平台管理员", "全局配置、租户管理、系统维护"],
            ["安全管理员", "安全策略配置、风险评估、告警处置、黑名单管理"],
            ["部门管理员", "本部门智能体管理、Token配额管理、查看本部门报告"],
            ["普通用户", "查看指定智能体的状态和基础报告"],
            ["审计员", "只读访问审计日志，不可修改任何配置"],
          ],
          [3000, 5960]
        ),

        emptyLine(),
        h2("10.2 数据隐私"),
        p("Uniguard 所有版本均部署在客户本地环境，平台采集和分析的数据默认不离开客户网络边界。关于数据隐私的关键说明："),

        bullet("数据不出域：日志、检测记录、评估报告等全部存储在客户服务器上"),
        bullet("流量分析范围：平台对AI API流量进行元数据分析（请求路径、响应状态、Token数量等），不存储请求/响应的完整业务内容体，除非检测到风险事件需要留存证据"),
        bullet("云端调用选项：若客户选择云端调用评估模型，检测数据将在加密传输至云端评估完成后删除，不用于模型训练"),
        bullet("客户告知义务：部署前向客户明确说明平台采集和处理的数据类型、存储位置和保留周期"),
        bullet("数据导出与删除：客户可随时导出或删除平台存储的数据，删除后不可恢复"),

        h2("10.3 外部系统集成"),
        p("平台提供标准化的API接口和Webhook推送能力，支持与企业现有安全体系对接。设计目标：客户通过配置即可完成对接，无需定制开发。"),

        boldP("集成能力"),
        bullet("告警Webhook：将检测告警实时推送到客户指定的HTTP端点（支持自定义Header和Payload模板）"),
        bullet("Syslog转发：将安全事件以标准Syslog格式转发至SIEM系统（如Splunk、ELK）"),
        bullet("REST API：提供完整的平台API，客户可通过API查询资产、触发扫描、获取报告、管理策略"),
        bullet("邮件/SMTP集成：告警邮件通知"),
        bullet("IM集成：支持钉钉、飞书、企业微信、Slack的消息推送"),

        boldP("低改造成本设计"),
        bullet('所有集成方式均为平台主动"推"或客户主动"拉"的标准HTTP/HTTPS协议'),
        bullet("无需客户在防火墙开放额外入站端口（Webhook为出站HTTP请求）"),
        bullet("API采用标准REST风格，基于API Key认证，提供OpenAPI/Swagger文档"),
        bullet("提供Python和Shell SDK，降低客户集成开发成本"),

        h2("10.4 评估模型鲁棒性（内部能力）"),
        p("评估模型自身的安全性和鲁棒性是平台的基础保障，属于内部技术能力，不面向客户展示为独立功能。平台将采取以下措施保障评估模型的可靠性："),
        bullet("评估模型的定期对抗测试和红队评估"),
        bullet("检测规则库的持续更新和误报率监控"),
        bullet("模型输出的可解释性（告知客户检测结论的依据）"),
        bullet("评估模型与业务智能体的环境隔离，防止相互影响"),

        new Paragraph({ children: [new PageBreak()] }),
      ],
    },

    // ═══════════════════════════════════════════════════════════
    // CHAPTER 11: COMPLIANCE & STANDARDS
    // ═══════════════════════════════════════════════════════════
    {
      properties: {
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 1440, right: 1800, bottom: 1440, left: 1800 },
        },
      },
      headers: {
        default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "Uniguard 产品设计文档", font: "Arial", size: 18, color: "AAAAAA" })] })] }),
      },
      footers: {
        default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "第 ", font: "Arial", size: 18 }), new TextRun({ children: [PageNumber.CURRENT], font: "Arial", size: 18 }), new TextRun({ text: " 页", font: "Arial", size: 18 })] })] }),
      },
      children: [
        h1("十一、合规与标准参考"),

        h2("11.1 遵循的安全标准"),
        p("Uniguard 的安全检测能力参考以下行业标准和规范："),

        boldP("国内标准"),
        bullet("《生成式人工智能服务安全基本要求》— 涵盖5大类31小类违规内容的检测要求"),
        bullet("《生成式人工智能服务管理暂行办法》— 对生成式AI服务的合规管理要求"),
        bullet("《个人信息保护法》— 个人隐私数据保护相关要求"),
        bullet("《数据安全法》— 数据分类分级和安全管理要求"),

        boldP("国际标准"),
        bullet("OWASP Top 10 for LLM Applications 2025 — LLM应用安全十大风险"),
        bullet("NIST AI Risk Management Framework — AI风险管理框架"),
        bullet("ISO/IEC 42001 — 人工智能管理体系标准"),

        h2("11.2 平台自身的合规设计"),
        bullet("客户数据完全本地化存储，平台不采集客户数据至外部"),
        bullet("平台配置和策略支持导出备份，满足审计和合规检查要求"),
        bullet("所有检测规则和风险判定逻辑可向客户解释，满足AI应用的可解释性要求"),
        bullet("平台版本更新机制透明，客户可控升级节奏"),

        h2("11.3 检测覆盖的违规类别"),
        p("参考《生成式人工智能服务安全基本要求》，平台检测覆盖的违规类别包括但不限于："),
        bullet("危害国家安全和社会稳定"),
        bullet("危害民族团结和社会和谐"),
        bullet("传播虚假信息"),
        bullet("侵犯他人合法权益"),
        bullet("传播淫秽色情和暴力恐怖信息"),
        bullet("法律法规禁止的其他内容"),
      ],
    },
  ],
});

// ── Generate ───────────────────────────────────────────────────
const OUTPUT = "C:/Users/张琳/Desktop/Uniguard产品设计_v2.docx";
Packer.toBuffer(doc).then((buffer) => {
  fs.writeFileSync(OUTPUT, buffer);
  console.log("Document generated: " + OUTPUT);
  console.log("Size: " + (buffer.length / 1024 / 1024).toFixed(2) + " MB");
});
