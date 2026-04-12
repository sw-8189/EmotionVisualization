
# 复平面诗歌可视化系统（开发版 PRD）
版本：1.0
目标：提供可直接用于开发的产品需求 + 技术方案 + 页面结构 + 数据结构 + 动画逻辑。

---

# 1 项目概述

## 1.1 项目目标

构建一个 Web 可视化系统，将古诗句转换为复数，并在复平面中动态展示其变化。

核心展示流程：

诗句 → 复数 → 复平面点 → 轨迹 → 幅角 → 模长 → 乘积升华

系统需要呈现两首诗：

- 《石头城》
- 《从军行七首·其四》

展示方式：

**微课动画播放式页面**

特点：

- 自动播放
- 可暂停
- 可拖动进度
- 可切换诗歌

---

# 2 系统结构

系统为前端可视化项目。

架构：

浏览器
↓
React应用
↓
Canvas绘图引擎
↓
动画时间轴控制

---

# 3 技术栈

前端框架

React + TypeScript

构建工具

Vite

样式

TailwindCSS

动画

GSAP

绘图

Canvas 2D

状态管理

Zustand

数学计算

自定义 Complex 类

---

# 4 页面结构

页面结构：

Header
Main
Footer

## Header

内容：

课程标题  
诗歌切换按钮

示例

[石头城] [从军行] [对比]

## Main

分为左右两部分

左侧：复平面动画  
右侧：诗句解释

布局比例

70% / 30%

## Footer

播放控制区

- 播放
- 暂停
- 倍速
- 时间轴

---

# 5 页面布局示意

```
----------------------------------
Header
----------------------------------

|        Complex Plane        | Text |
|        Animation            | Info |
|                             |      |
|                             |      |

----------------------------------
Playback Timeline
----------------------------------
```

---

# 6 复平面设计

坐标轴范围

x : -1.3 → 1.3

y : -1.1 → 1.7

网格

每 0.5 单位

原点

(0,0)

---

# 7 数据模型

定义复数结构

```ts
type Complex = {
 a:number
 b:number
}
```

诗句数据

```ts
type Step = {
 id:string
 line:string
 complex:Complex
 arg?:number
 modulus?:number
}
```

诗歌结构

```ts
type Poem = {
 title:string
 steps:Step[]
}
```

---

# 8 诗歌数据

## 石头城

Z1 = 1 + 1i

Z2 = 0.5 - 0.8i

Z3 = 1 + 0.9i

Z4 = 0.3 + 0.95i

乘积

Z = -0.555 + 1.22i

---

## 从军行

Z1 = 1 + 0.6i

Z2 = 0.9 + 0.7i

Z3 = 0.8 + 1.0i

Z4 = 0.4 + 1.4i

乘积

Z = -1.08 + 1.52i

---

# 9 复平面组件

组件名称

ComplexPlane

职责

- 绘制坐标轴
- 绘制点
- 绘制轨迹
- 绘制幅角
- 绘制模长

---

# 10 坐标转换

数学映射

```
canvasX = centerX + real * scale
canvasY = centerY - imag * scale
```

注意

Canvas y 轴向下，需要反转。

---

# 11 动画系统

动画采用

GSAP Timeline

结构

```
timeline
 ├ axisAppear
 ├ pointAppear
 ├ lineDraw
 ├ argShow
 ├ modulusShow
 ├ multiplyHighlight
```

---

# 12 动画流程

## 1 坐标轴出现

时间

2秒

效果

轴线绘制

---

## 2 逐句落点

步骤

1 显示诗句

2 显示复数

3 点从原点移动

4 显示标签

---

## 3 轨迹绘制

顺序

Z1 → Z2

Z2 → Z3

Z3 → Z4

---

## 4 幅角展示

绘制

扇形角度

显示

θ

---

## 5 模长展示

绘制

半径

显示

|Z|

---

## 6 乘积高潮

步骤

聚焦 Z3 Z4

展示乘法

结果点出现

第二象限高亮

---

# 13 UI 风格

整体风格

简洁
学术
克制

颜色

黑白灰

强调色

蓝色

字体

无衬线

---

# 14 组件结构

React组件结构

```
App
 ├ Header
 ├ PoemPlayer
 │   ├ ComplexPlane
 │   ├ NarrationPanel
 │   └ TimelineController
 └ FooterControls
```

---

# 15 复数工具类

```ts
class Complex{

 constructor(a,b){
  this.a=a
  this.b=b
 }

 multiply(z){

  return {
   a:this.a*z.a - this.b*z.b,
   b:this.a*z.b + this.b*z.a
  }

 }

 modulus(){
  return Math.sqrt(this.a*this.a + this.b*this.b)
 }

 arg(){
  return Math.atan2(this.b,this.a)
 }

}
```

---

# 16 开发步骤

第一阶段

项目初始化

第二阶段

复平面组件

第三阶段

诗歌数据

第四阶段

动画系统

第五阶段

UI布局

第六阶段

移动端适配

---

# 17 性能要求

帧率

60fps

重绘策略

只在动画帧更新

Canvas使用

devicePixelRatio

---

# 18 验收标准

必须满足

1 点坐标正确

2 动画可播放

3 轨迹正确

4 乘积点正确

5 页面结构清晰

---

# 19 扩展能力

系统未来可支持

更多诗歌

复数参数可配置

JSON数据驱动

