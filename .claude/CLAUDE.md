## Publications 维护规则

### 1. 新增论文位置

每次加入新论文时，**直接加到对应 section 的 HTML 最上面**（即第一个 `<div class="pub">` 之前）。不要插入到中间或末尾。

- Conference 论文：加到 `<h3>Conference</h3>` 之后的第一篇论文之前
- Journal 论文：加到 `<h3>Journal</h3>` 之后的第一篇论文之前
- Preprint 论文：加到 `<h3>Preprint</h3>` 之后的第一篇论文之前

### 2. 编号规则

- **不要修改已有论文的 HTML 编号标签**（如 C1、C2、J1 等）
- 新论文使用下一个可用编号（如已有 C1-C7，新论文标记为 C8）
- JS 会在页面加载时自动重新编号：最上面的论文显示最大编号

### 3. 论文格式

```html
<!-- C{N} - {会议缩写} {年份} -->
<div class="pub" data-bib="{BibTeX 键名}" data-selected="false">
  <div class="pub-left">
    <img class="intro-img frame" src="images/conf/{会议缩写小写}{年份后两位}.png" alt="paper preview">
  </div>
  <div class="pub-right">
    <div class="title">[C{N}] {论文标题}</div>
    <div class="authors">
      <font style="font-size: 11pt;">
        {作者列表}, <b><u>Tianyi Zheng</u></b>, {其余作者}
      </font>
    </div>
    <div class="pub-bottom">
      <span class="tags">[<a class="tag" href="{论文链接或#}" target="_blank">Paper</a>]</span>
      <span class="place">{会议全称} ({会议缩写}) {年份}</span>
    </div>
  </div>
</div>
```

### 4. 图片规则

- 预览图按类型放在 `images/` 子目录下：
  - Conference：`images/conf/`
  - Journal：`images/journal/`
  - Preprint：`images/preprint/`
  - Logo：`images/logo/`
- 命名格式：`{会议缩写小写}{年份后两位}.png`（如 `icml26.png`、`cvpr26.png`）
- Preprint 图片沿用 `p{N}.png` 或自定义命名
- 新论文图片需要随代码一起提交到 GitHub

### 5. data-selected 属性

- `data-selected="true"`：在 Selected 视图中显示
- `data-selected="false"`：仅在 Full 视图中显示
- 默认新论文设为 `false`，需要时再改为 `true`

### 6. 页面底部更新时间

每次修改 index.html 后，**必须同步更新页面底部的时间**为最新月份。

- 位置：`index.html` 中搜索 `Last updated:`
- 格式：`Last updated: {Mon}, {YYYY}.`（如 `Last updated: May, 2026.`）
- 此规范文件（`.claude/CLAUDE.md`）同步到 GitHub，公开可见，不要在里面写私人信息；`.claude/` 里的其他文件（如 `settings.local.json`）不同步

### 7. 忽略 `.DS_Store`

`.DS_Store` 是 macOS 系统文件，**永远不同步到 GitHub**，也无需再询问。已在 `.gitignore` 中忽略；如果它仍出现在 `git status` 中，使用 `git rm --cached .DS_Store` 取消跟踪即可。

### 8. 每篇论文的 Cite（BibTeX）

每篇论文下面都有 Cite 按钮，点开显示这篇论文的 BibTeX。新增论文时**必须同时做两件事**：

1. 在 `data/publications.bib` 里加一条 BibTeX，放在同类论文（Conference / Journal / Preprint）的最前面，顺序和 `index.html` 一致。
   - 优先从 dblp 复制：https://dblp.org/pid/178/6920-1.html ，键名沿用 dblp 的（如 `DBLP:conf/eccv/YangZCL26`），去掉 `timestamp`、`biburl`、`bibsource`、`editor` 字段。
   - dblp 还没收录（或只有 arXiv 版本）时，按论文页面手写，键名用 `{第一作者姓小写}{年份}{标题首个实词小写}`（如 `yue2026physremover`）；等 dblp 收录正式版本后再替换成 dblp 条目，并同步改 `index.html` 里的 `data-bib`。
2. 在 `index.html` 这篇论文的 `<div class="pub" ...>` 上加 `data-bib="{键名}"`，和 bib 文件里的键名完全一致。

- 页面上的作者、长字段会在显示时自动按框宽换行，`publications.bib` 文件本身保持 dblp 原格式，不要手动合并成一行。
- `data/publications.bib` 需要随代码一起提交到 GitHub（页面运行时会读取它）。

