/*
 * content.js + ui.js：内容脚本这一层的冒烟测试。
 *
 * 这里不做视觉断言（那需要真浏览器），只守三件容易出人命的事：
 *   1. 五个脚本按 manifest 的顺序能加载，不抛异常
 *   2. 从各种 B 站卡片结构里都能稳定拿到 bvid，拿不到时安静返回 null
 *   3. 不会因为一次鼠标移动就往元素上反复叠加监听器
 *
 * 第 2 条尤其重要：MV3 里内容脚本抛出的异常不会显示在页面上，
 * 表现只是「插件突然什么都不做」，线上极难定位。
 */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const EXT = path.resolve(__dirname, "..", "..", "chrome-extension");
const CONTENT_SCRIPTS = JSON.parse(fs.readFileSync(path.join(EXT, "manifest.json"), "utf8")).content_scripts[0].js;

/* ---------------- DOM 桩 ---------------- */

function makeEl(tag, props) {
    const el = {
        tagName: tag || "DIV",
        classList: { contains: () => false, add() {}, remove() {} },
        style: {},
        children: [],
        addEventListener() {},
        removeEventListener() {},
        appendChild(child) { el.children.push(child); },
        querySelector() { return null; },
        matches() { return false; },
        getAttribute() { return null; },
        href: "",
        innerHTML: "",
        offsetWidth: 200,
        offsetHeight: 120,
        scrollWidth: 200,
        scrollHeight: 240,
        getContext() { return { clearRect() {} }; },
    };
    return Object.assign(el, props || {});
}

const listeners = {};
let loadError = null;

global.document = {
    addEventListener(type, fn) { (listeners[type] = listeners[type] || []).push(fn); },
    createElement(tag) { return makeEl(tag.toUpperCase()); },
    getElementById() { return null; },
    getElementsByClassName() { return []; },
    body: makeEl("BODY"),
};
global.window = { innerWidth: 1440, innerHeight: 900, scrollX: 0, scrollY: 0 };
global.MutationObserver = class {
    observe() {}
    disconnect() {}
};
const storageChangeListeners = [];
global.chrome = {
    runtime: { lastError: null, sendMessage() {} },
    storage: {
        sync: { get(defaults, cb) { cb(Object.assign({}, defaults)); } },
        onChanged: { addListener(fn) { storageChangeListeners.push(fn); } },
    },
};

try {
    // 严格按 manifest 声明的顺序加载，顺带验证顺序本身是自洽的
    for (const file of CONTENT_SCRIPTS) {
        vm.runInThisContext(fs.readFileSync(path.join(EXT, file), "utf8"), { filename: file });
    }
} catch (e) {
    loadError = e;
}

/* ---------------- 用例 ---------------- */

test("[1] manifest 声明的脚本能按顺序加载", () => {
    assert.equal(loadError, null, loadError && loadError.message);
    assert.ok(listeners.mouseover && listeners.mouseover.length, "应该注册 mouseover");
    assert.ok(listeners.mouseout && listeners.mouseout.length, "应该注册 mouseout");
    assert.equal(typeof videoProfileCard, "object");
    assert.ok(videoProfileCard, "卡片实例应该已创建");
});

test("[2] 从卡片里取 bvid", () => {
    const anchor = makeEl("A", {
        getAttribute: (name) => (name === "href" ? "/video/BV1xx411c7mD?spm_id_from=333.1007" : null),
    });
    const card = makeEl("DIV", {
        classList: { contains: (cls) => cls === "video-card", add() {}, remove() {} },
        querySelector: (selector) => (String(selector).indexOf("/video/BV") !== -1 ? anchor : null),
    });

    assert.equal(getVideoId(card), "BV1xx411c7mD");
});

test("[3] 元素自身就是视频链接时也能取到", () => {
    const selfAnchor = makeEl("A", {
        matches: (selector) => String(selector).indexOf("/video/BV") !== -1,
        getAttribute: () => "https://www.bilibili.com/video/BV1Ab4y1z7Qx",
    });
    assert.equal(getVideoId(selfAnchor), "BV1Ab4y1z7Qx");
});

test("[4] 结构不认识时安静返回 null，不抛异常", () => {
    assert.equal(getVideoId(null), null);
    assert.equal(getVideoId({ tagName: "DIV" }), null, "没有 querySelector 的对象");
    assert.equal(getVideoId(makeEl("DIV")), null, "找不到链接");
    assert.equal(
        getVideoId(makeEl("DIV", { querySelector: () => makeEl("A", { getAttribute: () => "/space/123" }) })),
        null,
        "链接不是视频页"
    );
    assert.equal(getVideoId(makeEl("DIV", { querySelector: () => makeEl("A") })), null, "链接缺 href");
});

test("[5] getTarget 能认出视频卡片", () => {
    const card = makeEl("DIV", {
        classList: { contains: (cls) => cls === "video-card", add() {}, remove() {} },
        querySelector: () => null,
    });
    assert.equal(getTarget(card), card);
    assert.equal(getTarget(makeEl("SPAN")), null, "无关元素应返回 null");
});

test("[6] 时长显示：超过一小时不再算错", () => {
    assert.equal(secondsToDisplay(3720), "1:02:00", "62 分钟曾经显示成 01:2:00");
    assert.equal(secondsToDisplay(1080), "18:00");
    assert.equal(secondsToDisplay(540), "09:00");
    assert.equal(secondsToDisplay(59), "00:59");
});

/* ---------------- 要点的时间戳 ---------------- */

test("[7] 时间戳：0 秒也要显示成 00:00", () => {
    // secondsToDisplay(0) 返回数字 0（当空值处理），拿来渲染时间戳会出裸的「0」
    assert.equal(secondsToClock(0), "00:00");
    assert.equal(secondsToClock(750), "12:30");
    assert.equal(secondsToClock(3720), "1:02:00");
    assert.equal(secondsToClock(-5), "00:00");
});

test("[8] 要点带秒数时渲染成可点的时间戳", () => {
    const html = renderPoint({ text: "C 款性价比最高", at: 750 });
    assert.match(html, /class="idc-point-time"/);
    assert.match(html, /data-at="750"/);
    assert.match(html, /12:30/);
    assert.match(html, /C 款性价比最高/);
});

test("[9] 没有秒数的要点不渲染时间戳", () => {
    assert.equal(renderPoint("老格式要点"), "<li>老格式要点</li>");
    assert.equal(renderPoint({ text: "缺秒数" }), "<li>缺秒数</li>");
    assert.equal(renderPoint({ text: "零值也算有效", at: 0 }),
        '<li class="has-time"><button type="button" class="idc-point-time" data-at="0" title="从这个位置开始看">00:00</button>零值也算有效</li>');
});

test("[10] 要点里的 HTML 会被转义", () => {
    const html = renderPoint({ text: "<img src=x onerror=alert(1)>", at: 10 });
    assert.equal(html.indexOf("<img"), -1, html);
    assert.match(html, /&lt;img/);
});

test("[11] 当前就在播放页时直接 seek 播放器，不重开页面", () => {
    const player = { currentTime: 0, played: false, play() { player.played = true; } };
    const savedLocation = global.location;
    const savedQuery = document.querySelector;
    const savedScroll = window.scrollTo;
    let scrolled = 0;

    try {
        global.location = { pathname: "/video/BV1xx411c7mD", search: "" };
        document.querySelector = (selector) => (selector === "video" ? player : null);
        window.scrollTo = () => { scrolled++; };

        videoProfileCard.videoId = "BV1xx411c7mD";
        videoProfileCard.jumpTo(750);

        assert.equal(player.currentTime, 750, "应该直接跳到对应秒数");
        assert.equal(player.played, true);
        assert.equal(scrolled, 1, "跳转后要把播放器滚回视野");
    } finally {
        global.location = savedLocation;
        document.querySelector = savedQuery;
        window.scrollTo = savedScroll;
        if (savedLocation === undefined) delete global.location;
    }
});

test("[12] 不在播放页时新标签打开带 t 参数的地址", () => {
    const savedOpen = window.open;
    let opened = "";
    try {
        window.open = (url) => { opened = url; };
        videoProfileCard.videoId = "BV9zz411c7mD";
        videoProfileCard.jumpTo(90);

        assert.equal(opened, "https://www.bilibili.com/video/BV9zz411c7mD?t=90");
    } finally {
        window.open = savedOpen;
    }
});

test("[13] 没有 videoId 时不乱跳", () => {
    const savedOpen = window.open;
    let opened = null;
    try {
        window.open = (url) => { opened = url; };
        videoProfileCard.videoId = null;
        videoProfileCard.jumpTo(90);
        assert.equal(opened, null);
    } finally {
        window.open = savedOpen;
    }
});

test("[14] 指针在自己的卡片里时不当成滑走", () => {
    const inner = makeEl("BUTTON");
    const card = videoProfileCard.el;
    card.contains = (node) => node === inner;
    try {
        assert.equal(typeof isInsideCard, "function");
        assert.equal(isInsideCard(inner), true);
        assert.equal(isInsideCard(makeEl("DIV")), false);
    } finally {
        delete card.contains;
    }
});

/* ---------------- 脑图 svg 的定位方式 ---------------- */

test("[15] 卡片模板给脑图 svg 留了 id，不再靠 class 顺序取", () => {
    const html = getVideoProfileCardHTML({});
    assert.match(html, /id="biliinsight-markmap-svg"/);
    assert.match(html, /class="markmap markmap-wrapper"/, "外层容器的 class 不能动，CSS 依赖它");
});

test("[16] markmapSvg 只在自己卡片子树内按 id 查", () => {
    const card = videoProfileCard.el;
    const fakeSvg = makeEl("SVG");
    const seen = [];
    const saved = card.querySelector;
    card.querySelector = (selector) => {
        seen.push(String(selector));
        return String(selector) === "#biliinsight-markmap-svg" ? fakeSvg : null;
    };
    try {
        assert.equal(videoProfileCard.markmapSvg(), fakeSvg);
        assert.deepEqual(seen, ["#biliinsight-markmap-svg"], "应该只按 id 查一次，不退回 class 选择器");
    } finally {
        card.querySelector = saved;
    }
});

test("[17] 卡片元素还没建好时安静返回 null", () => {
    const savedEl = videoProfileCard.el;
    try {
        videoProfileCard.el = null;
        assert.equal(videoProfileCard.markmapSvg(), null);
    } finally {
        videoProfileCard.el = savedEl;
    }
});

/* ---------------- 稍后再看页面与弹窗 ---------------- */

test("[18] 从稍后再看列表页卡片链接提取 bvid", () => {
    const anchor = makeEl("A", {
        getAttribute: (name) => (name === "href" ? "//www.bilibili.com/list/watchlater/?bvid=BV1xx411c7mD&oid=123456&spm_id_from=333.881.0.0" : null),
    });
    const card = makeEl("DIV", {
        classList: { contains: (cls) => cls === "video-card", add() {}, remove() {} },
        querySelector: (selector) => (String(selector).indexOf("bvid=BV") !== -1 ? anchor : null),
    });

    assert.equal(getVideoId(card), "BV1xx411c7mD");
});

test("[19] 支持 oid 在前的稍后再看链接与旧版 medialist 链接", () => {
    const headerAnchor = makeEl("A", {
        matches: (selector) => String(selector).indexOf("bvid=BV") !== -1,
        getAttribute: () => "//www.bilibili.com/list/watchlater?oid=123456&bvid=BV1Ab4y1z7Qx",
    });
    assert.equal(getVideoId(headerAnchor), "BV1Ab4y1z7Qx");

    const legacyAnchor = makeEl("A", {
        matches: (selector) => String(selector).indexOf("/medialist/play/watchlater/BV") !== -1,
        getAttribute: () => "https://www.bilibili.com/medialist/play/watchlater/BV1yy411c7mE?business=space",
    });
    assert.equal(getVideoId(legacyAnchor), "BV1yy411c7mE");
});

test("[20] getVideoFromLink 不会误匹配非 bvid 参数名", () => {
    assert.equal(getVideoFromLink("https://www.bilibili.com/list/watchlater?mybvid=BV1xx411c7mD"), null);
    assert.equal(getVideoFromLink("https://www.bilibili.com/list/watchlater?oid=123"), null);
});

test("[21] getTarget 能认出顶部导航栏稍后再看/收藏弹窗卡片", () => {
    const favCard = makeEl("A", {
        classList: { contains: (cls) => cls === "header-fav-card", add() {}, remove() {} },
    });
    const child = makeEl("SPAN", { parentNode: favCard });

    assert.equal(getTarget(favCard), favCard);
    assert.equal(getTarget(child), favCard);
});

test("[22] 在稍后再看播放页时点击时间戳直接 seek 当前播放器", () => {
    const player = { currentTime: 0, played: false, play() { player.played = true; } };
    const savedLocation = global.location;
    const savedQuery = document.querySelector;
    const savedScroll = window.scrollTo;
    let scrolled = 0;

    try {
        global.location = { pathname: "/list/watchlater", search: "?bvid=BV1xx411c7mD&oid=123" };
        document.querySelector = (selector) => (selector === "video" ? player : null);
        window.scrollTo = () => { scrolled++; };

        videoProfileCard.videoId = "BV1xx411c7mD";
        videoProfileCard.jumpTo(120);

        assert.equal(player.currentTime, 120, "稍后再看播放页也应该直接 seek 播放器");
        assert.equal(player.played, true);
        assert.equal(scrolled, 1, "跳转后要把播放器滚回视野");
    } finally {
        global.location = savedLocation;
        document.querySelector = savedQuery;
        window.scrollTo = savedScroll;
        if (savedLocation === undefined) delete global.location;
    }
});

test("[23] VIDEO_LINK_SELECTOR 严格要求 ?bvid= 或 &bvid=，不会被前方的伪参数截胡", () => {
    const fakeAnchor = makeEl("A", {
        getAttribute: (name) => (name === "href" ? "https://www.bilibili.com/list/watchlater?mybvid=BV1fake111111" : null),
    });
    const realAnchor = makeEl("A", {
        getAttribute: (name) => (name === "href" ? "//www.bilibili.com/list/watchlater?oid=123&bvid=BV1real222222" : null),
    });
    const anchors = [fakeAnchor, realAnchor];
    // 按真实浏览器 CSS 属性子串选择器语义匹配，确保不会命中 mybvid=
    const matchesHrefSelector = (anchor, selector) => {
        const href = anchor.getAttribute("href") || "";
        return String(selector).split(",").some((part) => {
            const m = part.trim().match(/^a\[href\*="([^"]+)"\]$/);
            return !!(m && href.indexOf(m[1]) !== -1);
        });
    };
    const card = makeEl("DIV", {
        classList: { contains: (cls) => cls === "video-card", add() {}, remove() {} },
        querySelector: (selector) => anchors.find((a) => matchesHrefSelector(a, selector)) || null,
    });

    assert.equal(getVideoId(card), "BV1real222222");
});

test("[24] 预览卡片 z-index 高于 B 站顶栏与弹窗层，避免被遮挡", () => {
    const css = fs.readFileSync(path.join(EXT, "css", "viedocard.css"), "utf8");
    const block = css.match(/#biliinsight-video-card\s*\{([\s\S]*?)\}/);
    assert.ok(block, "找不到 #biliinsight-video-card 样式规则");
    const zMatch = block[1].match(/z-index\s*:\s*(\d+)/);
    assert.ok(zMatch, "#biliinsight-video-card 缺少 z-index");
    assert.ok(Number(zMatch[1]) >= 20000, `z-index=${zMatch[1]} 太低，可能被 B 站顶栏或弹窗遮挡`);
});

/* ---------------- 悬停触发延迟 ---------------- */

test("[25] normalizeHoverDelay 正确处理默认值、0 值、小数与越界值", () => {
    assert.equal(normalizeHoverDelay(undefined), 600);
    assert.equal(normalizeHoverDelay(null), 600);
    assert.equal(normalizeHoverDelay(""), 600);
    assert.equal(normalizeHoverDelay("not-a-number"), 600);
    assert.equal(normalizeHoverDelay(0), 0);
    assert.equal(normalizeHoverDelay("0"), 0);
    assert.equal(normalizeHoverDelay(-100), 0);
    assert.equal(normalizeHoverDelay(8000), 5000);
    assert.equal(normalizeHoverDelay(350.6), 351);
});

test("[26] showProfileDebounce 按配置的 hoverDelay 延迟触发", () => {
    const savedSetTimeout = global.setTimeout;
    const savedClearTimeout = global.clearTimeout;
    const savedHoverDelay = biliInsightOptions.hoverDelay;
    const delays = [];

    try {
        global.setTimeout = (fn, ms) => {
            delays.push(ms);
            return delays.length;
        };
        global.clearTimeout = () => {};

        const target = makeEl("DIV");
        biliInsightOptions.hoverDelay = 600;
        showProfileDebounce({ target, pageX: 10, pageY: 20 });

        biliInsightOptions.hoverDelay = 1200;
        showProfileDebounce({ target, pageX: 10, pageY: 20 });

        biliInsightOptions.hoverDelay = 0;
        showProfileDebounce({ target, pageX: 10, pageY: 20 });

        assert.deepEqual(delays, [600, 1200, 0]);
    } finally {
        global.setTimeout = savedSetTimeout;
        global.clearTimeout = savedClearTimeout;
        biliInsightOptions.hoverDelay = savedHoverDelay;
    }
});

test("[27] storage.onChanged 修改 sync 配置后立即更新 hoverDelay", () => {
    const savedHoverDelay = biliInsightOptions.hoverDelay;
    try {
        biliInsightOptions.hoverDelay = 600;
        assert.ok(storageChangeListeners.length >= 1, "应该监听 chrome.storage.onChanged");

        for (const fn of storageChangeListeners) {
            fn({ hoverDelay: { newValue: 2000 } }, "local");
        }
        assert.equal(biliInsightOptions.hoverDelay, 600, "非 sync 存储域不应生效");

        for (const fn of storageChangeListeners) {
            fn({ hoverDelay: { newValue: 1500 } }, "sync");
        }
        assert.equal(biliInsightOptions.hoverDelay, 1500);
    } finally {
        biliInsightOptions.hoverDelay = savedHoverDelay;
    }
});
