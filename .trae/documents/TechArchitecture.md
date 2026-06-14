## 1. 架构设计

```mermaid
graph TB
    subgraph "前端层 (3721端口)"
        A["React + TypeScript"]
        B["React Router 路由"]
        C["Zustand 状态管理"]
        D["TailwindCSS 样式"]
        E["Lucide React 图标"]
    end
    
    subgraph "后端层 (8721端口)"
        F["Express + TypeScript"]
        G["RESTful API 路由"]
        H["业务逻辑层 (Service)"]
        I["数据访问层 (Repository)"]
    end
    
    subgraph "数据层"
        J["data/ JSON 数据文件 (独立目录)"]
        K["assets/ 素材资源 (独立目录)"]
    end
    
    A --> F
    F --> G
    G --> H
    H --> I
    I --> J
    I --> K
```

## 2. 技术描述

- **前端**: React@18 + TypeScript + Vite + TailwindCSS@3 + Zustand + React Router DOM + Lucide React
- **初始化工具**: vite-init
- **后端**: Express@4 + TypeScript
- **数据库**: 使用JSON文件模拟（存储于data/目录），无需额外数据库服务
- **端口配置**:
  - 前端开发服务器: 3721端口
  - 后端API服务: 8721端口
- **数据与素材隔离**: 
  - `data/` 目录存放所有JSON数据文件（商品、订单、用户、库存等）
  - `assets/` 目录存放图片、模板等素材资源

## 3. 路由定义

### 3.1 前端路由

| 路由 | 页面 | 说明 |
|------|------|------|
| / | 首页 | Banner轮播、热卖商品、定制入口 |
| /customize | 定制搭配页 | 配件/吊坠/绳款选择、实时预览、自动计价 |
| /products | 商品列表页 | 分类检索、搜索、筛选排序 |
| /products/:id | 商品详情页 | 商品信息、规格选择、购买操作 |
| /cart | 购物车页 | 商品列表、数量调整、结算 |
| /orders | 订单中心 | 订单列表、状态筛选、物流跟踪 |
| /orders/:id | 订单详情页 | 订单详情、售后申请 |
| /admin | 后台仪表盘 | 数据概览、销售统计 |
| /admin/inventory | 配件库存管理 | 配件CRUD、库存管理、缺货预警 |
| /admin/templates | 款式模板管理 | 模板列表、编辑、上下架 |
| /admin/orders | 订单流水管理 | 订单列表、状态流转、物流录入 |
| /admin/export | 数据导出 | 批量导出数据 |
| /login | 登录页 | 用户/管理员登录 |

### 3.2 后端API路由

| 方法 | 路由 | 说明 |
|------|------|------|
| GET | /api/parts | 获取配件列表（支持分类筛选） |
| GET | /api/parts/:id | 获取配件详情 |
| POST | /api/parts | 新增配件（管理员） |
| PUT | /api/parts/:id | 更新配件信息（管理员） |
| DELETE | /api/parts/:id | 删除配件（管理员） |
| PUT | /api/parts/:id/stock | 调整配件库存（管理员） |
| GET | /api/products | 获取成品商品列表 |
| GET | /api/products/:id | 获取商品详情 |
| POST | /api/products | 新增商品（管理员） |
| PUT | /api/products/:id | 更新商品（管理员） |
| DELETE | /api/products/:id | 删除商品（管理员） |
| GET | /api/templates | 获取定制模板列表 |
| POST | /api/templates | 保存定制模板 |
| PUT | /api/templates/:id | 更新模板（管理员） |
| DELETE | /api/templates/:id | 删除模板（管理员） |
| POST | /api/customize/calculate | 计算定制组合价格 |
| GET | /api/cart | 获取用户购物车 |
| POST | /api/cart | 添加商品到购物车 |
| PUT | /api/cart/:itemId | 更新购物车商品数量 |
| DELETE | /api/cart/:itemId | 删除购物车商品 |
| GET | /api/orders | 获取订单列表（支持状态筛选） |
| GET | /api/orders/:id | 获取订单详情 |
| POST | /api/orders | 创建订单（自动扣减库存） |
| PUT | /api/orders/:id/status | 更新订单状态 |
| PUT | /api/orders/:id/logistics | 录入物流信息（管理员） |
| POST | /api/orders/:id/refund | 申请售后 |
| GET | /api/admin/stats | 获取仪表盘统计数据 |
| GET | /api/admin/low-stock | 获取缺货预警列表 |
| GET | /api/export/orders | 导出订单数据 |
| GET | /api/export/inventory | 导出库存数据 |
| GET | /api/export/sales | 导出销售数据 |
| POST | /api/auth/login | 用户登录 |
| POST | /api/auth/admin/login | 管理员登录 |

## 4. API 类型定义

```typescript
// 配件类型
type PartCategory = 'accessory' | 'pendant' | 'rope';

interface Part {
  id: string;
  name: string;
  category: PartCategory;
  price: number;
  stock: number;
  warningThreshold: number;
  image: string;
  description: string;
  color?: string;
  material?: string;
  createdAt: string;
  updatedAt: string;
}

// 成品商品
interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  images: string[];
  description: string;
  specs: { name: string; options: string[] }[];
  sales: number;
  isHot: boolean;
  createdAt: string;
}

// 定制模板
interface CustomTemplate {
  id: string;
  name: string;
  accessoryId: string;
  pendantId: string;
  ropeId: string;
  totalPrice: number;
  isPublished: boolean;
  createdAt: string;
}

// 购物车
interface CartItem {
  id: string;
  type: 'product' | 'custom';
  productId?: string;
  customConfig?: {
    accessoryId: string;
    pendantId: string;
    ropeId: string;
  };
  name: string;
  image: string;
  price: number;
  quantity: number;
  addedAt: string;
}

// 订单状态
type OrderStatus = 'pending_making' | 'making' | 'pending_shipment' | 'shipped' | 'delivered' | 'refunding' | 'refunded';

interface OrderItem {
  type: 'product' | 'custom';
  productId?: string;
  customConfig?: {
    accessoryId: string;
    pendantId: string;
    ropeId: string;
  };
  name: string;
  image: string;
  price: number;
  quantity: number;
}

interface Logistics {
  company: string;
  trackingNo: string;
  timeline: { time: string; status: string; location?: string }[];
}

interface AfterSales {
  reason: string;
  description: string;
  status: 'pending' | 'processing' | 'resolved' | 'rejected';
  messages: { sender: 'user' | 'admin'; content: string; time: string }[];
  createdAt: string;
}

interface Order {
  id: string;
  orderNo: string;
  userId: string;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  logistics?: Logistics;
  afterSales?: AfterSales;
  address: {
    name: string;
    phone: string;
    address: string;
  };
  createdAt: string;
  updatedAt: string;
}

// 用户
interface User {
  id: string;
  username: string;
  role: 'user' | 'admin';
  createdAt: string;
}

// 统计数据
interface DashboardStats {
  todayOrders: number;
  todaySales: number;
  lowStockCount: number;
  pendingOrders: number;
  salesTrend: { date: string; amount: number }[];
  categorySales: { category: string; amount: number }[];
}
```

## 5. 服务器架构图

```mermaid
graph TB
    subgraph "API 路由层"
        R1["/api/auth/* 认证路由"]
        R2["/api/parts/* 配件路由"]
        R3["/api/products/* 商品路由"]
        R4["/api/templates/* 模板路由"]
        R5["/api/customize/* 定制路由"]
        R6["/api/cart/* 购物车路由"]
        R7["/api/orders/* 订单路由"]
        R8["/api/admin/* 管理路由"]
        R9["/api/export/* 导出路由"]
    end
    
    subgraph "业务逻辑层 (Service)"
        S1["AuthService"]
        S2["PartService"]
        S3["ProductService"]
        S4["TemplateService"]
        S5["CustomizeService"]
        S6["CartService"]
        S7["OrderService"]
        S8["AdminService"]
        S9["ExportService"]
    end
    
    subgraph "数据访问层 (Repository)"
        RP1["PartRepository"]
        RP2["ProductRepository"]
        RP3["TemplateRepository"]
        RP4["CartRepository"]
        RP5["OrderRepository"]
        RP6["UserRepository"]
    end
    
    subgraph "数据存储 (JSON文件)"
        D1["data/parts.json"]
        D2["data/products.json"]
        D3["data/templates.json"]
        D4["data/carts.json"]
        D5["data/orders.json"]
        D6["data/users.json"]
    end
    
    R1 --> S1
    R2 --> S2
    R3 --> S3
    R4 --> S4
    R5 --> S5
    R6 --> S6
    R7 --> S7
    R8 --> S8
    R9 --> S9
    
    S1 --> RP6
    S2 --> RP1
    S3 --> RP2
    S4 --> RP3
    S5 --> RP1
    S6 --> RP4
    S7 --> RP5
    S7 --> RP1
    S7 --> RP2
    S8 --> RP1
    S8 --> RP2
    S8 --> RP5
    S9 --> RP1
    S9 --> RP2
    S9 --> RP5
    
    RP1 --> D1
    RP2 --> D2
    RP3 --> D3
    RP4 --> D4
    RP5 --> D5
    RP6 --> D6
```

## 6. 数据模型

### 6.1 ER图

```mermaid
erDiagram
    USER ||--o{ ORDER : "创建"
    USER ||--o{ CART : "拥有"
    CART ||--o{ CART_ITEM : "包含"
    ORDER ||--o{ ORDER_ITEM : "包含"
    ORDER ||--o| LOGISTICS : "有"
    ORDER ||--o| AFTER_SALES : "有"
    PRODUCT ||--o{ ORDER_ITEM : "被购买"
    PART ||--o{ CUSTOM_CONFIG : "被组合"
    TEMPLATE ||--|| PART : "使用配件"
    TEMPLATE ||--|| PART : "使用吊坠"
    TEMPLATE ||--|| PART : "使用绳款"
    
    USER {
        string id PK
        string username
        string role
        string createdAt
    }
    
    PART {
        string id PK
        string name
        string category
        number price
        number stock
        number warningThreshold
        string image
        string description
        string color
        string material
        string createdAt
        string updatedAt
    }
    
    PRODUCT {
        string id PK
        string name
        string category
        number price
        number stock
        string images
        string description
        string specs
        number sales
        boolean isHot
        string createdAt
    }
    
    TEMPLATE {
        string id PK
        string name
        string accessoryId FK
        string pendantId FK
        string ropeId FK
        number totalPrice
        boolean isPublished
        string createdAt
    }
    
    CART {
        string id PK
        string userId FK
    }
    
    CART_ITEM {
        string id PK
        string cartId FK
        string type
        string productId FK
        string customConfig
        number quantity
        string addedAt
    }
    
    ORDER {
        string id PK
        string orderNo
        string userId FK
        number totalAmount
        string status
        string address
        string createdAt
        string updatedAt
    }
    
    ORDER_ITEM {
        string id PK
        string orderId FK
        string type
        string productId FK
        string customConfig
        number price
        number quantity
    }
    
    LOGISTICS {
        string id PK
        string orderId FK
        string company
        string trackingNo
        string timeline
    }
    
    AFTER_SALES {
        string id PK
        string orderId FK
        string reason
        string description
        string status
        string messages
        string createdAt
    }
```

### 6.2 初始数据

系统将包含以下初始Mock数据：
- 10种配件（accessory）：不同材质、颜色的配饰
- 10种吊坠（pendant）：不同造型、主题的吊坠
- 10种绳款（rope）：不同颜色、材质、长度的绳款
- 8件成品商品：已上架的热卖饰品
- 5个定制模板：推荐组合
- 3个用户账号（含1个管理员）
- 若干示例订单（覆盖各状态）
