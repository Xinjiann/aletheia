<div align="center">

[English](README.md) &nbsp;·&nbsp; **简体中文**

# Aletheia

*ἀλήθεια — 去蔽*

> 遗忘的反义词。事物以本来面目显露的状态。

</div>

---

我们活在被精心安排过的视野里。短视频、推荐流、那个比我们自己更早知道我们会点哪里的时间线——能看见什么，越来越是别人替我们挑选的。我们吸收离我们最近的人的意见、声音最大的人的框架，然后误以为那是自己对世界的理解。

算法之下，还埋着一层更深的边界：**语言**。语言并不只决定我们能读懂哪些文字。它承载着一个国家的立场、一个地区的预设、一个体制的沉默。同一件事，被用俄语、英语、中文报道时，常常已经不是同一件事——只是我们极少察觉，因为我们极少同时读完这三种。

要看清，一个人需要一个本不存在的视角——一个高于任何一种语言、任何一个算法、任何一个国家自我叙述的视角。古人称之为「俯察」，希腊人称之为 *aletheia*：事物如其所是地显露出来，不再被包裹它的语言所遮蔽。

Aletheia 想做的，就是这件事——克制地、片面地、不假装无所不知地。一个工具，让一个人，为一个具体的问题，在很短的时间里，站到他独自无法站到的位置上。

## 它做什么

给 Aletheia 一个话题、一个论断、或一个事件，它会：

- **跨语言检索**——不止英文，而是这件事所牵涉的人们使用的语言。
- **跨来源类型检索**——主流媒体、草根论坛、区域报刊、参考资料。
- **按"立场"而非"来源"聚类**——你看见的是话语的形状，不只是它的体量。
- **告诉你哪些被一致认同、哪些仍在争议、哪些是信息盲点**——并且每一条归纳都可追溯到它原始的说话人、原始的语言。

Aletheia 不告诉你什么是真的。它告诉你正在被说的是什么、由谁说、从何处说——剩下的判断，交给你。把一个信息茧房换成一个看上去更自信的信息茧房，会让这件事失去意义。我们呈现视角，不替你裁决视角。

## 关于名字

*Aletheia*（ἀλήθεια）是希腊语中"真"的词——但它的字面意思是**去蔽**。海德格尔用这个词来描述某种被遮蔽之物显露为它本身的瞬间。我们选这个名字，是因为它恰好刻画了这件工具想做的事：不是制造真相，而是揭开覆盖物——让一个事物可以从比算法允许的更多的角度被看见。

## 架构

系统由两半组成，刻意分开。

```
┌────────────────────────────────────────────┐
│  web/   Next.js 15 + Vercel AI SDK         │
│   ├─ 落地页 + 查询输入                      │
│   ├─ /q/[id] 流式结果页                     │
│   └─ /api/query  ← BFF, 透传 SSE            │
└──────────────┬─────────────────────────────┘
               │  SSE
               ▼
┌────────────────────────────────────────────┐
│  api/   FastAPI + LangGraph                │
│                                            │
│  Phase 1 — 开放式 Agent Loop               │
│   Agent 自主决定该用什么工具、搜什么语言，  │
│   直到声明覆盖完成、调用 finish()。         │
│                                            │
│  Phase 2 — 确定性综合                       │
│   LangGraph: load → cluster → write cards  │
└──────────────┬─────────────────────────────┘
               │
               ▼
        ┌──────────────┐
        │  PostgreSQL  │  queries / findings / perspectives / events
        └──────────────┘
```

最关键的架构决策：**Phase 1 是开放式 agent loop**——agent 通过工具调用自由选择检索策略，让它跟着话题本身走到哪里就走到哪里。**Phase 2 是确定性流水线**——强制聚类、结构化输出，确保用户拿到的永远是一张清晰的视角地图，而不是一段意识流。在该开放的地方开放，在该克制的地方克制。

## 如何运行

### 准备
- Node.js 20+
- Python 3.11+
- Docker（用于 Postgres）

### 1. 启动 Postgres
```bash
docker compose up -d
```

### 2. 后端
```bash
cd api
python -m venv .venv && source .venv/bin/activate
pip install -e .
cp .env.example .env       # 填入 MOONSHOT_API_KEY (Kimi)
python -m app.db.init      # 建表
uvicorn app.main:app --reload --port 8000
```

### 3. 前端
```bash
cd web
npm install
cp .env.example .env.local
npm run dev
```

打开 http://localhost:3000。

## 当前可用

- 端到端的：查询 → SSE 流 → 视角卡片渲染
- 开放式 agent loop 与工具分派（Tavily 网页搜索已接入；其余工具留好接口待对接）
- Postgres 持久化：queries / findings / perspectives / events
- Phase 2 综合流水线（LangGraph 骨架，强制 JSON 输出）

## 尚未构建

- `reddit_search`、`gdelt_search`、`x_search`、`wiki_multilang` 的真实实现——见 `api/app/agent/tools/`
- 基于 embedding 的预聚类，用于更高质量的视角分组
- 来源标签系统（国家、媒体性质、所有权——**永远不做政治光谱打分**）
- 跨语言立场去重
- 结果页顶部的"共识 / 分歧 / 盲点"摘要带

完整的设计推理与路线图见 [DESIGN.md](DESIGN.md)。

## 项目结构

```
aletheia/
├── DESIGN.md                  # 产品与系统设计推理
├── docker-compose.yml         # Postgres
├── web/                       # Next.js 前端 + BFF
│   ├── app/
│   │   ├── page.tsx           # 落地页
│   │   ├── q/[id]/page.tsx    # 流式结果页
│   │   └── api/query/         # BFF 代理
│   ├── components/
│   └── lib/
└── api/                       # FastAPI 后端
    ├── app/
    │   ├── main.py            # FastAPI 入口
    │   ├── api/routes.py      # /query 端点
    │   ├── agent/
    │   │   ├── loop.py        # Phase 1: 开放式 agent loop
    │   │   ├── synthesis.py   # Phase 2: LangGraph 流水线
    │   │   └── tools/         # 工具实现
    │   └── db/                # SQLAlchemy 模型与 session
    └── pyproject.toml
```

---

<div align="center">

*对抗一座大围墙的小小尝试。*

</div>
