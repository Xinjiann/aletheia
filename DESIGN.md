# Aletheia — Product & System Design

> 设计文档。沉淀产品立项、MVP 范围、交互形态、数据源策略、Agent 架构、技术选型等所有讨论结论。

---

## 1. 立项与产品哲学

### 1.1 我们要解决什么

人在巨大的信息茧房中：

- 短视频、推荐流——能看到什么由算法决定。
- 周围言论、个人圈子——观点被有限的来源左右。
- **语言是更深层的隔离**：它不只决定能读懂什么，还承载家国、地区、意识形态的潜文本。同一事件在不同国家的呈现可能根本不是一件事。
- 普通人没有"上帝视角"——无法天然获取一件事在多个角度、多个语言、多个立场下的完整图景。

**一个值得追求的能力**：能清楚一件事在多角度的立场上如何被讨论，并在此基础上客观判断。

### 1.2 产品假设

"如果给一个工具，让用户输入一个话题/论断，它能跨语言、跨地区、跨来源检索，并按立场聚类、结构化展示——人类的认知判断会变得更清醒。"

### 1.3 关键产品立场

**呈现，不仲裁**。Aletheia 不告诉用户什么是真的，不给"事实核查判定"。它只把所有视角平铺出来，让用户自己判断。这是与 Snopes / PolitiFact / 维基百科类工具的核心区分，也是产品长期能成立的边界。

如果滑向"AI 替你做结论"，就成了新的信息茧房。

---

## 2. 命名

**Aletheia**（古希腊语 ἀλήθεια）—— "去蔽"。海德格尔用它指真理的显露：被遮蔽的事物重新出现。

这与产品的精神内核同构：揭开算法、语言、地缘遮蔽的事物。

备选过：
- 宏大叙事档：Argus（百眼巨人）、Anti-Babel、Pleroma
- 人文档：Other Eyes、Vantage、Horizons、Common Ground
- 小而美档：Facet、Loom、Mosaic、Aperture、Nuance

最终选择 Aletheia——适合长期、有"哲学重量"。冷启动期会在严肃用户圈（学术、记者、研究者）自然传播，他们一看即懂并会替产品解释。

---

## 3. 核心循环

> **输入一个话题/论断 → 跨语言跨地区检索 → 按"立场"而非"来源"聚类 → 结构化展示分歧与共识 → 每个观点都可追溯到原始证据**

四个关键词：
- **跨语言**：不止英中，要触及话题相关的所有主要语种。
- **按立场聚类**：不是按媒体或国家。同一立场可能来自不同媒体，不同立场也可能在同一媒体内出现。
- **共识与分歧**：用户最稀缺的认知支架——比观点列表本身更有价值。
- **可追溯**：每个归纳都附原始引文链接，防止 LLM 编立场。

---

## 4. MVP 功能范围

### 4.1 P0 — 不做就不成立

#### 1) 查询理解
- 对输入做分类：是事实性问题、争议话题、还是具体论断？
- 抽取实体、事件时间/地点。
- 生成多语言查询变体（至少中/英，再加一两种相关语言。涉及俄乌就加俄语，涉及中东就加阿拉伯/希伯来）。

#### 2) 多源检索
- MVP 起点：英文（Google/Bing API）、中文（Bing zh-CN）、再加 1 种语言验证多语言路径。
- 来源三档：主流媒体 / 维基百科多语言版本 / 论坛或博客（Reddit、知乎）。
- 每条结果保存：原文片段、URL、语言、来源地区、抓取时间。

#### 3) 观点聚类与归纳（核心差异化）
- LLM 把片段按**立场**聚类——而非按媒体。比如：支持 / 反对 / 中立 / 阴谋论 / 官方口径。
- 每个聚类生成：立场摘要 + 主要论据 + 哪些来源/语言/地区持这个立场。
- **强引用**：每句归纳都附编号引文，前端可点击跳回原文。防 LLM 编立场的关键机制。

#### 4) 共识 vs 分歧视图
- 顶部结构：「各方都同意的事实」/「主要争议点」/「信息空白」。
- 这是产品最有价值的认知支架。

#### 5) 结果页 + 引用追溯
- 每个观点卡片可展开看原始片段（原文 + 译文并列）。
- 点击进入来源页。

### 4.2 P1 — 余力即可做
- **来源标签**：国家/地区、媒体性质（官方/独立/民间）。**不做政治光谱打分**——那是政治化雷区，MVP 阶段只做事实性标签。
- **进度流式展示**：检索哪个语言、找到几条、正在归纳——"思考过程可见"对信任感关键。
- **追问 / 深挖**：选中某个观点，继续问"为什么他们这么认为"。
- **时间维度**：持续性事件按时间线展示立场如何演变。

### 4.3 砍掉（MVP 不做）
- 用户账号、历史、收藏（session 级即可）
- 分享卡片
- **事实核查判定**（"这是不是真的"）—— 产品定位是呈现，不是仲裁
- 推送 / 监控
- 移动端优化

---

## 5. UX 与交互形态

### 5.1 首页
极简——一个输入框 + 几个示例话题。

示例选择本身就是产品调性：放一两个跨国争议话题 + 一两个本地话题。**不要只放敏感政治议题**，否则用户预期会跑偏。

### 5.2 结果页布局（从上到下）

1. **顶部摘要带**：「共识 / 主要分歧 / 信息盲点」三栏，每栏 2-3 行。
2. **观点卡片网格**：每张卡片包含：
   - 立场名
   - 一句话摘要
   - 来源标签（语言/地区图标、来源数）
   - "展开看证据"按钮
3. **侧栏或底部**：所有原始来源列表，可按语言/地区筛选。
4. **追问框**：常驻底部，针对当前结果继续提问。

### 5.3 流式 UX

检索是慢操作（多语言并发 + LLM 归纳，10-30 秒级）。必须把过程做出来：

- "正在搜索中文来源…找到 12 条"
- "正在归纳俄语观点…"
- "正在按立场聚类…"

否则用户会以为卡死。Vercel AI SDK 的 streaming 正好用上。

---

## 6. 关键设计决策与权衡

| 决策点 | 取舍 | MVP 选择 |
|---|---|---|
| 检索深度 vs 速度 | 每语言抓 10 条 vs 30 条 | 10-15，先把闭环跑通 |
| "立场"由谁判定 | LLM 自由生成 vs 必须有证据 | **必须从检索片段中提取证据**，无证据立场不展示 |
| 中文来源访问 | 海外节点抓墙内难 | 接受不对称，明确告知"中文来源以海外可访问为主" |
| 产品边界 | 是否做事实核查 | **不做**。首页明确"呈现观点，不判断真伪" |
| 立场标签是否带情感 | 中性 vs 倾向性 | **中性**——"描述位置，不评价位置" |
| 显示原文 vs 只译文 | 三选一 | 原文 + 译文并列 |

---

## 7. 数据源策略：分层 + 服务化爬虫

社交媒体上才有真正多元的声音，但获取性差异巨大。按 MVP 工作量分三层：

### Tier 1 — 直接接 API（能用就先用）

| 来源 | 价值 | 实现 |
|---|---|---|
| **Reddit** | 英文论坛流量最大入口 | 官方 OAuth API，免费够用 |
| **YouTube 评论** | 争议议题下"普通人怎么说" | 官方 API，免费 |
| **GDELT** | **MVP 必接**：免费、跨 100+ 语言新闻库，2h 延迟 | 2.0 DOC API: `api.gdeltproject.org/api/v2/doc/doc` |
| **维基百科多语言版本** | 同条目跨语言差异是观点差异金矿 | MediaWiki API per language |
| **Hacker News** | 科技议题 | Firebase API，免费 |

### Tier 2 — 服务化爬虫（按量付费，不自己造轮子）

| 来源 | 实现 |
|---|---|
| **X (Twitter)** | 放弃官方 API（太贵）。Apify Tweet Scraper actor 或 RapidAPI，~$0.25-0.40/千条 |
| **微博** | `m.weibo.cn` JSON 接口 + 代理可行但极脆。MVP 建议 Bright Data / Apify 现成 actor |
| **小红书 / 抖音 / TikTok** | 全部走第三方爬虫，反爬最猛 |
| **知乎** | Apify 有 actor，优先级低 |

### Tier 3 — 通用网页正文抽取

| 工具 | 说明 |
|---|---|
| **Firecrawl / Jina Reader / Tavily** | 把任意 URL 转成干净 markdown。MVP 必备：agent 拿到搜索结果链接后用这类工具抓正文 |

### MVP 第一版要接的最小集合

Reddit + GDELT + 维基多语言 + Jina Reader + X (via Apify) + 微博 (via Apify) —— 六个数据源足够撑起"多语言多角度"的产品故事。小红书/抖音延后。

### 两个容易忽略的点

#### 信噪比过滤要在检索层做
不要把噪音都塞进 LLM context。每个社交源按互动量过滤——例如 X 只看 >50 互动的帖子。否则机器人内容会把信号淹没。

#### 去重和归一
同一新闻会被多家媒体转载，同一观点会被很多人复读。需要在入库时做近似去重（simhash / embedding 聚类）。否则"100 条结果"其实是"5 个独立观点 × 20 次复读"，会污染聚类质量。

---

## 8. Agent 架构：开放采集 + 确定性综合

**核心架构决策**：不要做成单一固定工作流，也不要做成纯开放 loop——做成两阶段混合。

### 8.1 为什么不是纯固定工作流

查询多样性极高，固定流程会反复在"该不该搜俄语""该不该看社交媒体"这些分支上写死规则。维护成本爆炸。

### 8.2 为什么不是纯开放 Agent Loop

虽然方向对，但三个问题：

1. **成本/延迟失控**：开放 loop 可能搜 30 次也可能 3 次就停。
2. **综合质量退化**：纯 loop 倾向广度优先浅搜索，最后让它"总结"时归纳质量不稳。
3. **结构化输出难保证**：前端要的是结构化卡片，纯 loop 输出会飘。

### 8.3 混合架构

```
[Phase 1: Open Agent Loop — 采集]
  Agent 拥有 search/fetch/note 系列 tool
  自主决定搜什么、用什么语言、什么时候够了
  调用 finish() 工具显式声明结束
  
[Phase 2: Deterministic Pipeline — 综合]
  对累积证据做：去重 → 立场聚类 → 共识/分歧提取 → 卡片生成
  固定流程，保证输出结构
```

Phase 2 仍然用 LLM，但 prompt 和输入输出 schema 是固定的，不再让 agent 自由发挥。

### 8.4 Tool / Skill 设计的几个关键

#### Tool 粒度做成"任务级"，不要做成"HTTP 级"

✅ `search_news_multilingual(topic, languages)`、`search_reddit(query)`、`search_x(query, min_engagement)`

❌ `http_get(url)`、`parse_html(html)` —— 太低层，agent 会浪费 token 在管道工作上

#### `note_finding` 工具——关键技巧

Agent 在搜索过程中，把"看到了什么观点/证据"通过这个工具结构化记录到一张表（stance / quote / source / language / region）。

三个好处：
1. Agent 不用把所有原文塞在 context 里
2. Loop 结束时已经有了结构化数据，Phase 2 直接吃这张表
3. 前端可以流式看到"agent 又记下了一条观点"

#### 显式 `finish(reason)` 替代"无 tool call 即结束"

让 agent 必须说明为什么停（"已覆盖中英俄三语，找到 4 类立场"）。服务端可校验覆盖度，不达标拒绝、强制继续。

#### Sub-agent 并行

当 agent 决定"同时搜中英俄三种语言"时，spawn 三个子 loop 并行跑，结果汇总回主 loop。这是 Anthropic research agent 和 Claude Code 自己用的模式，对延迟改善明显。子 agent 共享 `note_finding` 表。

#### 可观测性

每个 tool call、observation、模型决策都写 DB。三个用途：
- 调试基础
- 前端"思考过程流式展示"的数据源
- 后续做 eval（测准确率）的训练数据

### 8.5 LangGraph 的定位

- **Phase 1（open loop）不用 LangGraph**，自己写 ~50 行 while 循环 + tool dispatch 即可。
- **Phase 2（synthesis pipeline）用 LangGraph 编排**——多步确定性流水线，DAG 表达自然。

两边都用对工具，不为用而用。

---

## 9. 技术栈与系统架构

```
┌────────────────────────────────────────────┐
│  web/  (Next.js 15 + Vercel AI SDK)        │
│   ├─ landing + query input                 │
│   ├─ /q/[id] streaming result page         │
│   └─ /api/query  ← BFF, proxies SSE        │
└──────────────┬─────────────────────────────┘
               │  SSE
               ▼
┌────────────────────────────────────────────┐
│  api/  (FastAPI + LangGraph)               │
│                                            │
│  Phase 1 — Open Agent Loop                 │
│   agent decides which tools to call until  │
│   it invokes finish(); tools include:      │
│   • web_search   • reddit_search           │
│   • gdelt_search • x_search                │
│   • wiki_multilang • fetch_page            │
│   • note_finding (structured evidence)     │
│                                            │
│  Phase 2 — Deterministic Synthesis         │
│   LangGraph: dedupe → cluster → cards      │
└──────────────┬─────────────────────────────┘
               │
               ▼
        ┌──────────────┐
        │  PostgreSQL  │  queries / findings / events
        └──────────────┘
```

### 9.1 选型理由

| 层 | 选择 | 原因 |
|---|---|---|
| 前端 + BFF | Next.js 15 + Vercel AI SDK | App Router 适合流式 SSE，BFF 模式天然隔离前端与后端 |
| 后端 | FastAPI (Python) | async 原生，LLM 生态 Python 最厚 |
| LLM 编排 | LangGraph | 仅用于 Phase 2 的确定性流水线，发挥它在 DAG 表达上的强项 |
| LLM | Kimi K2.6 (OpenAI-compatible API) | 中文友好、agentic 能力强、价格合理 |
| 数据库 | PostgreSQL | JSONB 适合存事件/发现的半结构化数据 |

### 9.2 BFF 透传 SSE

Next.js Route Handler 直接返回 upstream body 实现零拷贝 SSE 代理。客户端不直连 Python，所有跨域、鉴权问题都收敛在 BFF。

### 9.3 流式 + 持久化双写

每个 agent 事件既推 in-memory pubsub（实时给当前 SSE 订阅者），又写 `events` 表（刷新页面能回放历史事件）。MVP 单进程足够；多 worker 部署时把 pubsub 换成 Redis pub/sub 或 Postgres LISTEN/NOTIFY。

---

## 10. 数据模型

### 10.1 表结构

#### `queries`
| 字段 | 说明 |
|---|---|
| id (UUID) | 主键 |
| question (text) | 用户输入 |
| status | pending / running / done / error |
| created_at | |

#### `findings`
Agent 通过 `note_finding` 写入的每条证据。

| 字段 | 说明 |
|---|---|
| id (UUID) | 主键 |
| query_id (FK) | |
| stance (text) | 短名词短语，描述立场 |
| quote (text) | 原文直接引用 |
| quote_translated (text, nullable) | 翻译（如原文非英文） |
| source_url (text) | |
| source_name (text) | |
| language | ISO 语言代码 |
| region | 国家/地区 |
| created_at | |

#### `perspectives`
Phase 2 聚类产物。

| 字段 | 说明 |
|---|---|
| id (UUID) | 主键 |
| query_id (FK) | |
| label (text) | 中性名词短语 |
| summary (text) | 1-2 句描述视角 |
| finding_ids (JSONB) | 支撑该视角的 finding id 列表 |
| languages (JSONB) | 涉及的语言列表 |
| regions (JSONB) | 涉及的地区列表 |

#### `events`
流式事件——既给 SSE 实时推送用，也支持刷新回放。

| 字段 | 说明 |
|---|---|
| id (UUID) | 主键 |
| query_id (FK) | |
| seq (int) | 顺序号 |
| type (text) | 事件类型 |
| payload (JSONB) | 事件数据 |
| created_at | |

### 10.2 事件协议

```typescript
type AletheiaEvent =
  | { type: "iteration_start"; payload: { number } }
  | { type: "model_text"; payload: { text } }
  | { type: "tool_call"; payload: { id, name, input } }
  | { type: "tool_result"; payload: { id, name, summary } }
  | { type: "finding_added"; payload: { id, stance, quote, source_url, language, region, ... } }
  | { type: "phase_change"; payload: { phase: "synthesis" } }
  | { type: "perspective"; payload: { label, summary, finding_ids, languages, regions } }
  | { type: "done"; payload: { finished } }
  | { type: "error"; payload: { message } }
```

---

## 11. Phase 1：Open Agent Loop 设计细节

### 11.1 系统提示原则（写入 SYSTEM_PROMPT）

1. **激进多样化**：单语言单地区搜索 = 失败。地缘话题强制覆盖所有当事方的母语。
2. **来源类型混合**：主流新闻（gdelt_search、web_search）+ 草根观点（reddit_search、x_search）+ 参考（wiki_multilang）。
3. **每个有意义的视角都用 `note_finding` 记录**——直接引用原文，stance 标签中性。
4. **质量优于数量**：跳过低互动社交噪音。
5. **覆盖即停**：调 `finish(reason)`，最少 3 种语言 + 5 个 finding。

### 11.2 工具集

| 工具 | 类型 | 说明 |
|---|---|---|
| `web_search` | 检索 | 通用网页搜索（Tavily） |
| `reddit_search` | 检索 | 英文论坛意见 |
| `gdelt_search` | 检索 | 跨语言新闻 |
| `x_search` | 检索 | 实时社交意见 |
| `wiki_multilang` | 检索 | 多语言条目对比 |
| `fetch_page` | 抓取 | URL → markdown |
| `note_finding` | **记录** | 写一条结构化证据 |
| `finish` | **结束** | 声明覆盖完成 |

### 11.3 并发策略

- `note_finding` / `finish` —— 串行（共享 DB session，避免竞争）
- 其他只读工具 —— `asyncio.gather` 并行

### 11.4 停止条件

| 条件 | 处理 |
|---|---|
| 调用 `finish()` | 正常结束，`finished=True` |
| 响应无 tool_calls | 警告日志，结束 |
| 达到 `AGENT_MAX_ITERATIONS` | 强制结束，提示"截断" |
| 任意异常 | 写 `error` 事件，状态置 error |

---

## 12. Phase 2：Synthesis Pipeline 设计

### 12.1 LangGraph 节点

```
START → load_findings → cluster_stances → write_perspectives → END
```

每个节点是纯异步函数，状态在 `SynthState` TypedDict 中流转。

### 12.2 聚类策略

MVP 版本：一次性 LLM 聚类——把所有 finding 喂给 LLM，要求返回 JSON 数组的 perspectives。

**已识别的待优化项**：
1. Embedding 预聚类减少 LLM context
2. LLM 仅负责给簇打标签，不负责分组
3. 每个标签必须有 ≥N 个支撑 finding 才输出

### 12.3 鲁棒性

- 强制 `response_format={"type":"json_object"}`，模型必须返回合法 JSON
- 失败 fallback：每个 finding 各自成一个 perspective（避免整次任务白跑）

---

## 13. 路线图（按 ROI 排序）

### 短期（让 MVP 真正可用）
1. **接 GDELT**（`gdelt_search.py`）—— 免费 + 跨语言新闻，最高杠杆。
2. **接 Reddit OAuth**（`reddit_search.py`）—— 免费 + 英文民意。
3. **改进聚类**（`synthesis.py:_cluster_stances`）—— embedding 预聚类 + LLM 打标签。
4. **接 Apify Tweet Scraper**（`x_search.py`）—— 付费但便宜。
5. **agent 兜底**—— 没调 finish 就停时的覆盖度检查、强制重试。

### 中期（产品力）
- 共识/分歧/盲点的顶部摘要带
- 来源标签系统（国家、媒体性质）
- 追问功能（基于已有 perspectives 继续问）
- 时间维度（事件演变线）

### 长期（产品边界）
- 立场演变追踪：同一话题在不同时间段视角如何漂移
- 多查询对照：同一事件、不同主体（A 国 vs B 国 vs 当事人）的视角对比
- 用户标注的"我同意 / 我不同意"反馈，作为聚类训练信号
- 内容审核与有害言论过滤策略（不评价立场，但要过滤暴力/仇恨）

### 永远不做
- 给立场打"对错"标签
- 政治光谱评分
- 替用户做结论

---

## 14. 已识别的风险与未决议题

| 风险 | 说明 | 当前对策 |
|---|---|---|
| LLM 编立场 | 模型把不存在的观点写进 perspective | `note_finding` 强制原文引用 + 引用回溯 UI |
| 中文来源不对称 | 海外节点抓墙内难 | 接受现状，UI 明确告知 |
| 反爬脆弱性 | 微博/小红书等 actor 可用性约 90% | 走第三方爬虫服务，单点失败不影响整体 |
| 聚类不稳定 | 同样输入两次跑结果可能不同 | 待引入 embedding 预聚类 + temperature=0 |
| 立场标签政治化 | "支持/反对"等词本身被一些读者视为站队 | 标签必须为中性描述性名词短语 |
| Kimi 并行 tool call 稳定性 | 比 Claude 略弱 | 默认 K2.6（agentic 能力较强），prompt 中强提示 |
| 单进程 pubsub 不可水平扩展 | MVP 单实例够用 | 多 worker 部署时换 Redis pub/sub |

---

## 15. 文档维护

- 当架构发生**结构性变化**（增减阶段、换 LLM provider、改持久化方案），更新本文档。
- 当**单个工具实现**变化（比如 reddit_search 从 stub 改为真实），更新工具代码内注释即可，不必动这里。
- README.md 只关心"怎么跑起来"；DESIGN.md 关心"为什么这么设计"。两者不重复内容。
