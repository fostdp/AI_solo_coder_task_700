## 1. 架构设计

```mermaid
flowchart TB
    subgraph "前端层"
        "React页面" --> "Canvas游戏引擎"
        "React页面" --> "参数控制面板"
        "React页面" --> "状态仪表盘"
        "React页面" --> "排行榜组件"
    end
    subgraph "后端层"
        "Express API" --> "游戏服务"
        "Express API" --> "排行榜服务"
    end
    subgraph "数据层"
        "SQLite数据库" --> "兵器参数表"
        "SQLite数据库" --> "破门快照表"
    end
    "前端层" -->|"REST API"| "后端层"
    "后端层" -->|"SQL"| "数据层"
```

## 2. 技术说明
- 前端：React@18 + TailwindCSS@3 + Vite + Zustand
- 初始化工具：vite-init
- 后端：Express@4 + TypeScript (ESM)
- 数据库：SQLite3 (better-sqlite3)
- 物理引擎：自研简化摆动与撞击模型
- 动画：Canvas 2D API + requestAnimationFrame

## 3. 路由定义
| 路由 | 用途 |
|------|------|
| / | 游戏主页面，包含Canvas和控制面板 |
| /result/:id | 破门结果快照详情页 |

## 4. API定义

### 4.1 保存兵器参数
- POST /api/weapons
- Request: `{ weight: number, amplitude: number }`
- Response: `{ id: number, weight: number, amplitude: number, createdAt: string }`

### 4.2 获取兵器参数
- GET /api/weapons/:id
- Response: `{ id: number, weight: number, amplitude: number, createdAt: string }`

### 4.3 保存破门快照
- POST /api/snapshots
- Request: `{ weaponId: number, totalHits: number, totalTime: number, totalForce: number, gateDurability: number, score: number }`
- Response: `{ id: number, weaponId: number, totalHits: number, totalTime: number, totalForce: number, gateDurability: number, score: number, createdAt: string }`

### 4.4 获取排行榜
- GET /api/leaderboard
- Response: `{ rankings: Array<{ id: number, weight: number, amplitude: number, totalHits: number, totalTime: number, score: number, createdAt: string }> }`

### 4.5 获取快照详情
- GET /api/snapshots/:id
- Response: `{ id: number, weapon: {...}, totalHits: number, totalTime: number, totalForce: number, gateDurability: number, score: number, createdAt: string }`

## 5. 服务器架构图

```mermaid
flowchart LR
    "Controller" --> "Service"
    "Service" --> "Repository"
    "Repository" --> "SQLite"
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    "weapons" {
        int id PK
        real weight
        real amplitude
        text createdAt
    }
    "snapshots" {
        int id PK
        int weaponId FK
        int totalHits
        real totalTime
        real totalForce
        real gateDurability
        real score
        text createdAt
    }
    "weapons" ||--o{ "snapshots" : "has"
```

### 6.2 数据定义语言

```sql
CREATE TABLE IF NOT EXISTS weapons (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    weight REAL NOT NULL,
    amplitude REAL NOT NULL,
    createdAt TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS snapshots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    weaponId INTEGER NOT NULL,
    totalHits INTEGER NOT NULL,
    totalTime REAL NOT NULL,
    totalForce REAL NOT NULL,
    gateDurability REAL NOT NULL DEFAULT 0,
    score REAL NOT NULL,
    createdAt TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (weaponId) REFERENCES weapons(id)
);

CREATE INDEX IF NOT EXISTS idx_snapshots_score ON snapshots(score DESC);
CREATE INDEX IF NOT EXISTS idx_snapshots_weaponId ON snapshots(weaponId);
```

## 7. 物理模型说明

### 7.1 摆动模型
- 冲锤视为单摆：θ(t) = θ_max × cos(ωt)
- 角频率：ω = √(g/L)，L为摆绳长度（固定3米）
- 冲锤最低点速度：v = √(2gL(1 - cos(θ_max)))

### 7.2 撞击模型
- 冲击力：F = m × v / Δt，其中Δt为撞击时间（0.05秒）
- 城门耐久度：初始100%，每次撞击减少 ΔD = F / D_threshold
- D_threshold根据城门材质设定（默认50000N）

### 7.3 得分计算
- 基础分 = 1000 / (totalTime × totalHits)
- 效率加成：如果总撞击次数 < 10，额外 ×1.5
- 最终得分 = 基础分 × 效率加成，取整数
