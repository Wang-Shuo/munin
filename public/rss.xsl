<?xml version="1.0" encoding="UTF-8"?>
<!-- 订阅地址在浏览器里直接打开时的样子：说明这是什么、怎么订阅，下面列出最近的条目。
     阅读器不读这个文件，只在浏览器里起作用；不支持 XSLT 的浏览器照旧显示原始 XML。 -->
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform" xmlns:atom="http://www.w3.org/2005/Atom">
  <xsl:output method="html" encoding="UTF-8" indent="no" doctype-system="about:legacy-compat" />
  <xsl:variable name="zh" select="starts-with(/rss/channel/language, 'zh')" />
  <xsl:variable name="self" select="/rss/channel/atom:link[@rel='self']/@href" />
  <xsl:variable name="editorial" select="contains($self, '/updates.xml')" />
  <!-- pubDate 是 “Wed, 26 Oct 2026 04:00:00 GMT”，改写成站内的点分日期 2026.10.26 -->
  <xsl:template name="dot-date">
    <xsl:param name="d" />
    <xsl:variable name="m" select="substring($d, 9, 3)" />
    <xsl:variable name="mm" select="string-length(substring-before('JanFebMarAprMayJunJulAugSepOctNovDec', $m)) div 3 + 1" />
    <xsl:value-of select="concat(substring($d, 13, 4), '.', format-number($mm, '00'), '.', substring($d, 6, 2))" />
  </xsl:template>
  <xsl:template match="/">
    <html>
      <xsl:attribute name="lang"><xsl:choose><xsl:when test="$zh">zh-CN</xsl:when><xsl:otherwise>en</xsl:otherwise></xsl:choose></xsl:attribute>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex" />
        <title><xsl:value-of select="/rss/channel/title" /> · RSS</title>
        <style>
          @font-face { font-family: 'Erode'; src: url('/fonts/erode-500.woff2') format('woff2'); font-weight: 500; font-display: swap; }
          @font-face { font-family: 'Erode'; src: url('/fonts/erode-400.woff2') format('woff2'); font-weight: 400; font-display: swap; }
          :root {
            color-scheme: light dark;
            --paper: #e5e1d8; --paper-2: #dad5ca; --paper-3: #cdc7ba;
            --ink: #2a1d17; --ink-2: #4c3b32; --ink-3: #66574d; --ink-5: #b5aaa0;
            --rule: rgba(42, 29, 23, 0.14); --accent: #2f6b47; --accent-ink: #245539;
            --serif: 'Erode', 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', 'STSong', serif;
          }
          @media (prefers-color-scheme: dark) {
            :root {
              --paper: #151613; --paper-2: #1e201b; --paper-3: #292b25;
              --ink: #ebe6da; --ink-2: #c8c1b3; --ink-3: #a59d90; --ink-5: #524c45;
              --rule: rgba(235, 230, 218, 0.14); --accent: #d4ae55; --accent-ink: #e0bf6f;
            }
          }
          * { box-sizing: border-box; margin: 0; }
          body { background: var(--paper); color: var(--ink); font: 400 18px/1.75 var(--serif); }
          ::selection { background: var(--accent); color: #fff; }
          a { color: inherit; text-decoration: underline; text-decoration-color: var(--ink-5); text-underline-offset: 0.25em; }
          a:hover { color: var(--accent-ink); text-decoration-color: currentColor; }
          :focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
          .wrap { max-width: 46em; margin: 0 auto; padding: clamp(48px, 9vh, 96px) 16px 96px; }
          h1 { font: 500 clamp(36px, 4vw, 64px)/1.1 var(--serif); letter-spacing: -0.03em; }
          .lede { margin-top: 24px; font-size: clamp(20px, 1.6vw, 24px); line-height: 1.6; }
          .how { margin-top: 32px; padding: 18px 20px; background: var(--paper-2); font-size: 16px; }
          .how p + p { margin-top: 8px; }
          .url { display: block; margin-top: 4px; font-weight: 500; overflow-wrap: anywhere; user-select: all; }
          .back { display: inline-block; margin-top: 16px; padding-block: 11px; font-size: 16px; }
          h2 { margin-top: 64px; font: 500 clamp(28px, 3vw, 44px)/1.15 var(--serif); letter-spacing: -0.02em; }
          ol { list-style: none; padding: 0; margin-top: 16px; }
          li { padding-block: 20px; border-bottom: 1px solid var(--rule); }
          .date { font-size: 13px; color: var(--ink-3); font-variant-numeric: tabular-nums; }
          .cat { margin-left: 12px; padding: 2px 8px; border-radius: 3px; background: var(--paper-3); color: var(--ink-2); }
          h3 { margin-top: 4px; font: 500 clamp(20px, 1.6vw, 24px)/1.4 var(--serif); }
          h3 a { text-decoration: none; }
          .desc { margin-top: 6px; font-size: 16px; color: var(--ink-2); white-space: pre-line; }
        </style>
      </head>
      <body>
        <main class="wrap">
          <h1><xsl:value-of select="/rss/channel/title" /></h1>
          <p class="lede">
            <xsl:choose>
              <xsl:when test="$editorial"><xsl:value-of select="/rss/channel/description" /></xsl:when>
              <xsl:when test="$zh">这是按发生日期排列的事件订阅源。把本页地址加入 RSS 阅读器，就能看到最新的大事。</xsl:when>
              <xsl:otherwise>Add this address to a feed reader to follow the latest events by the date they happened.</xsl:otherwise>
            </xsl:choose>
          </p>
          <div class="how">
            <p>
              <xsl:choose>
                <xsl:when test="$zh">复制下面的地址，粘到 Feedly、Inoreader 或 NetNewsWire 这类阅读器的“添加订阅”里。不用注册，也不用留邮箱。</xsl:when>
                <xsl:otherwise>Copy the address below and paste it into “Add feed” in a reader such as Feedly, Inoreader or NetNewsWire. No sign-up, no email address.</xsl:otherwise>
              </xsl:choose>
              <xsl:if test="$self"><span class="url"><xsl:value-of select="$self" /></span></xsl:if>
            </p>
          </div>
          <a class="back" href="{/rss/channel/link}">
            <xsl:choose>
              <xsl:when test="$zh">回到 <xsl:value-of select="/rss/channel/title" /> →</xsl:when>
              <xsl:otherwise>Go to the site →</xsl:otherwise>
            </xsl:choose>
          </a>
          <h2>
            <xsl:choose>
              <xsl:when test="$editorial and $zh">最近的编辑更新</xsl:when>
              <xsl:when test="$editorial">Recent editorial updates</xsl:when>
              <xsl:when test="$zh">订阅里的 <xsl:value-of select="count(/rss/channel/item)" /> 件事</xsl:when>
              <xsl:otherwise>The <xsl:value-of select="count(/rss/channel/item)" /> events in the feed</xsl:otherwise>
            </xsl:choose>
          </h2>
          <ol>
            <xsl:for-each select="/rss/channel/item">
              <li>
                <p class="date"><xsl:call-template name="dot-date"><xsl:with-param name="d" select="pubDate" /></xsl:call-template><span class="cat"><xsl:value-of select="category" /></span></p>
                <h3><a href="{link}"><xsl:value-of select="title" /></a></h3>
                <p class="desc"><xsl:value-of select="description" /></p>
              </li>
            </xsl:for-each>
          </ol>
        </main>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
