(()=>{
var $ = (() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // vendetta:@vendetta/metro
  var require_metro = __commonJS({
    "vendetta:@vendetta/metro"(exports, module) {
      module.exports = vendetta.metro;
    }
  });

  // vendetta:@vendetta/metro/common
  var require_common = __commonJS({
    "vendetta:@vendetta/metro/common"(exports, module) {
      module.exports = vendetta.metro.common;
    }
  });

  // vendetta:@vendetta/plugin
  var require_plugin = __commonJS({
    "vendetta:@vendetta/plugin"(exports, module) {
      module.exports = vendetta.plugin;
    }
  });

  // src/index.js
  var index_exports = {};
  __export(index_exports, {
    onLoad: () => onLoad,
    onUnload: () => onUnload,
    settings: () => settings
  });
  var import_metro = __toESM(require_metro(), 1);
  var import_common = __toESM(require_common(), 1);
  var import_plugin = __toESM(require_plugin(), 1);
  var h = import_common.React.createElement;
  var { View, Text, TextInput, Switch, TouchableOpacity, ScrollView, StyleSheet } = import_common.ReactNative;
  var DISCORD_EPOCH = 1420070400000n;
  var seq = 0n;
  var store = (name) => {
    try {
      return (0, import_metro.findByStoreName)(name);
    } catch {
      return null;
    }
  };
  function snowflake() {
    try {
      seq = seq + 1n & 0xfffn;
      const ms = BigInt(Date.now()) - DISCORD_EPOCH;
      return (ms << 22n | 1n << 17n | 1n << 12n | seq).toString();
    } catch {
      return Date.now().toString() + Math.floor(Math.random() * 1e6).toString().padStart(6, "0");
    }
  }
  function makeDeviceId() {
    let digits = "";
    for (let i = 0; i < 18; i++) digits += Math.floor(Math.random() * 10);
    return "device-" + digits;
  }
  function resolveUser(id) {
    const us = store("UserStore");
    const u = us && id ? us.getUser(id) : null;
    if (u) {
      return {
        id: u.id,
        username: u.username || "user_" + String(u.id).slice(-4),
        discriminator: u.discriminator || "0",
        global_name: u.globalName || null,
        avatar: u.avatar || null,
        bot: !!u.bot,
        public_flags: u.publicFlags || 0,
        avatar_decoration_data: u.avatarDecorationData || null
      };
    }
    const current = us && us.getCurrentUser ? us.getCurrentUser() : null;
    const fallbackId = id || (current ? current.id : "0");
    return {
      id: fallbackId,
      username: "user_" + String(fallbackId).slice(-4),
      discriminator: "0",
      global_name: null,
      avatar: null,
      bot: false,
      public_flags: 0,
      avatar_decoration_data: null
    };
  }
  function buildEmbeds(content, imageUrl) {
    if (!imageUrl) return [];
    const match = /(https?:\/\/[^\s<>()]+)/i.exec(content || "");
    const link = match ? match[1] : null;
    let title = "Embed";
    if (link) {
      try {
        title = new URL(link).hostname.replace(/^www\./, "");
      } catch {
        title = "Embed";
      }
    }
    return [
      {
        type: "rich",
        url: link || void 0,
        title,
        description: link || void 0,
        color: 5793266,
        image: { url: imageUrl, proxy_url: imageUrl, width: 400, height: 300 }
      }
    ];
  }
  function injectLocal({ channelId, userId, content, showEmbed, imageUrl }) {
    const cs = store("ChannelStore");
    const channel = cs && cs.getChannel(channelId);
    if (!channel) {
      throw new Error("Channel " + channelId + " not in cache. Open it once, then send.");
    }
    const id = snowflake();
    const ts = (/* @__PURE__ */ new Date()).toISOString();
    const author = resolveUser(userId);
    const guildId = channel.guild_id ?? null;
    const message = {
      id,
      channel_id: channelId,
      guild_id: guildId,
      author,
      member: guildId ? {
        id: author.id,
        roles: [],
        nick: null,
        joined_at: ts,
        deaf: false,
        mute: false,
        flags: 0,
        pending: false,
        premium_since: null
      } : null,
      content: content || "",
      timestamp: ts,
      edited_timestamp: null,
      tts: false,
      mention_everyone: false,
      mentions: [],
      mention_roles: [],
      attachments: [],
      embeds: showEmbed ? buildEmbeds(content, imageUrl) : [],
      pinned: false,
      type: 0,
      flags: 0,
      components: [],
      nonce: id,
      state: "SENT",
      channel_type: channel.type
    };
    import_common.FluxDispatcher.dispatch({
      type: "MESSAGE_CREATE",
      channelId,
      message,
      optimistic: false,
      isPushNotification: false
    });
    return message;
  }
  function normalizeAction(a) {
    const rec = {
      channelId: String(a.channelId || "").trim(),
      userId: String(a.userId || "").trim(),
      content: String(a.content || ""),
      showEmbed: a.showEmbed !== false,
      imageUrl: String(a.imageUrl || "").trim()
    };
    if (!rec.channelId) throw new Error("Action missing channelId.");
    return rec;
  }
  async function remotePoll(base, deviceId, token, since) {
    const headers = token ? { Authorization: "Bearer " + token } : {};
    const res = await fetch(
      base + "/poll?device=" + encodeURIComponent(deviceId || "") + "&since=" + since,
      { headers }
    );
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    return {
      reset: !!data.reset,
      actions: Array.isArray(data.actions) ? data.actions : []
    };
  }
  async function remotePing(base, token) {
    const headers = token ? { Authorization: "Bearer " + token } : {};
    const res = await fetch(base + "/ping", { headers });
    if (!res.ok) throw new Error("HTTP " + res.status);
    return true;
  }
  var s = StyleSheet.create({
    wrap: { flex: 1, backgroundColor: "#313338" },
    scroll: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 64 },
    label: { color: "#dbdee1", fontSize: 14, fontWeight: "700", marginTop: 18, marginBottom: 6 },
    header: { color: "#f2f3f5", fontSize: 18, fontWeight: "800", marginTop: 28 },
    hint: { color: "#949ba4", fontSize: 12, marginBottom: 6, lineHeight: 16 },
    input: {
      backgroundColor: "#1e1f22",
      color: "#f2f3f5",
      borderRadius: 6,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 15,
      borderWidth: 1,
      borderColor: "#2b2d31"
    },
    inputMulti: { minHeight: 96, textAlignVertical: "top" },
    row: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: 20
    },
    rowLabel: { color: "#dbdee1", fontSize: 14, fontWeight: "700" },
    btn: { marginTop: 14, borderRadius: 6, paddingVertical: 13, alignItems: "center" },
    btnPrimary: { backgroundColor: "#5865f2" },
    btnSecondary: { backgroundColor: "#4e5058" },
    btnDanger: { backgroundColor: "#da373c" },
    btnText: { color: "#ffffff", fontSize: 15, fontWeight: "700" },
    note: { color: "#949ba4", fontSize: 12, marginTop: 10, lineHeight: 16 },
    status: { fontSize: 13, marginTop: 12, fontWeight: "600" },
    ok: { color: "#57f287" },
    err: { color: "#f23f43" },
    card: {
      backgroundColor: "#2b2d31",
      borderRadius: 8,
      paddingHorizontal: 12,
      paddingVertical: 10,
      marginTop: 8
    },
    cardText: { color: "#dbdee1", fontSize: 15, fontWeight: "700", lineHeight: 19 },
    cardMeta: { color: "#949ba4", fontSize: 12, marginTop: 4 }
  });
  function Field(props) {
    return h(
      View,
      null,
      h(Text, { style: s.label }, props.label),
      h(TextInput, {
        style: [s.input, props.multiline ? s.inputMulti : null],
        value: props.value,
        onChangeText: props.onChange,
        placeholder: props.placeholder,
        placeholderTextColor: "#6d6f78",
        multiline: !!props.multiline,
        autoCapitalize: "none",
        autoCorrect: false,
        secureTextEntry: !!props.secret,
        keyboardType: props.numeric ? "number-pad" : "default",
        selectionColor: "#5865f2"
      })
    );
  }
  function Panel() {
    const [channelId, setChannelId] = import_common.React.useState(import_plugin.storage.channelId || "");
    const [userId, setUserId] = import_common.React.useState(import_plugin.storage.userId || "");
    const [content, setContent] = import_common.React.useState(import_plugin.storage.content || "");
    const [showEmbed, setShowEmbed] = import_common.React.useState(import_plugin.storage.showEmbed !== false);
    const [imageUrl, setImageUrl] = import_common.React.useState(import_plugin.storage.imageUrl || "");
    const [status, setStatus] = import_common.React.useState(null);
    const [remoteEnabled, setRemoteEnabled] = import_common.React.useState(!!import_plugin.storage.remoteEnabled);
    const [remoteUrl, setRemoteUrl] = import_common.React.useState(import_plugin.storage.remoteUrl || "");
    const [deviceId, setDeviceId] = import_common.React.useState(import_plugin.storage.deviceId || "");
    const [remoteToken, setRemoteToken] = import_common.React.useState(import_plugin.storage.remoteToken || "");
    const [pollMs, setPollMs] = import_common.React.useState(String(import_plugin.storage.pollMs || 500));
    const [remoteStatus, setRemoteStatus] = import_common.React.useState(null);
    const [cache, setCache] = import_common.React.useState(
      () => Array.isArray(import_plugin.storage.messages) ? import_plugin.storage.messages.slice() : []
    );
    const persist = (patch) => {
      Object.assign(import_plugin.storage, patch);
    };
    const say = (text, ok) => setStatus({ text, ok });
    const sayRemote = (text, ok) => setRemoteStatus({ text, ok });
    import_common.React.useEffect(() => {
      import_plugin.storage.remoteEnabled = remoteEnabled;
      import_plugin.storage.remoteUrl = remoteUrl;
      import_plugin.storage.deviceId = deviceId;
      import_plugin.storage.remoteToken = remoteToken;
      import_plugin.storage.pollMs = Math.max(250, Number(pollMs) || 500);
    }, [remoteEnabled, remoteUrl, deviceId, remoteToken, pollMs]);
    const pushCache = (rec) => {
      if (!Array.isArray(import_plugin.storage.messages)) import_plugin.storage.messages = [];
      import_plugin.storage.messages.push(rec);
      if (import_plugin.storage.messages.length > 200) import_plugin.storage.messages.splice(0, import_plugin.storage.messages.length - 200);
      setCache(import_plugin.storage.messages.slice());
    };
    const sendRec = (rec) => {
      const message = injectLocal(rec);
      pushCache(rec);
      return message;
    };
    const onSend = () => {
      if (!channelId.trim()) return say("Channel ID is empty.", false);
      if (!content.trim() && !imageUrl.trim()) return say("Nothing to send.", false);
      try {
        const message = sendRec({
          channelId: channelId.trim(),
          userId: userId.trim(),
          content,
          showEmbed,
          imageUrl: imageUrl.trim()
        });
        persist({ channelId, userId, content, showEmbed, imageUrl });
        say("Sent locally as " + message.author.username + " \u2014 " + message.id, true);
      } catch (e) {
        say(String(e.message || e), false);
      }
    };
    const onReplay = () => {
      const list = Array.isArray(import_plugin.storage.messages) ? import_plugin.storage.messages : [];
      if (!list.length) return say("Cache is empty.", false);
      let ok = 0;
      let fail = 0;
      for (const rec of list) {
        try {
          injectLocal(rec);
          ok++;
        } catch {
          fail++;
        }
      }
      say("Replayed " + ok + (fail ? " \u2014 " + fail + " skipped (channel not cached)" : ""), ok > 0);
    };
    const onClear = () => {
      import_plugin.storage.messages = [];
      setCache([]);
      say("Cache cleared.", true);
    };
    const remoteBase = () => {
      const base = remoteUrl.trim().replace(/\/+$/, "");
      if (!base) throw new Error("Remote URL is empty.");
      return base;
    };
    const applyRemoteAction = (a) => sendRec(normalizeAction(a));
    const pollRemote = async () => {
      const base = remoteBase();
      const sinceArg = Number(import_plugin.storage.lastSeq) || 0;
      const { reset, actions } = await remotePoll(base, deviceId, remoteToken.trim(), sinceArg);
      let maxId = reset ? 0 : sinceArg;
      let applied = 0;
      let failed = 0;
      for (const a of actions) {
        try {
          applyRemoteAction(a);
          applied++;
        } catch {
          failed++;
        }
        if (typeof a.id === "number" && a.id > maxId) maxId = a.id;
      }
      import_plugin.storage.lastSeq = maxId;
      return { applied, failed };
    };
    const testRemote = async () => {
      sayRemote("Testing\u2026", true);
      try {
        await remotePing(remoteBase(), remoteToken.trim());
        sayRemote("Server reachable.", true);
      } catch (e) {
        sayRemote("Unreachable: " + String(e.message || e), false);
      }
    };
    const loadFromPC = async () => {
      sayRemote("Loading\u2026", true);
      try {
        const r = await pollRemote();
        sayRemote(
          "Loaded " + r.applied + " message(s)" + (r.failed ? " \u2014 " + r.failed + " skipped" : ""),
          r.applied > 0
        );
      } catch (e) {
        sayRemote(String(e.message || e), false);
      }
    };
    import_common.React.useEffect(() => {
      if (!remoteEnabled) return void 0;
      let alive = true;
      let timer = null;
      const tick = async () => {
        if (!alive) return;
        try {
          const r = await pollRemote();
          if (alive && r.applied) {
            sayRemote("Remote: injected " + r.applied + " message(s).", true);
          }
        } catch (e) {
          if (alive) sayRemote("Poll failed: " + String(e.message || e), false);
        }
        if (alive) timer = setTimeout(tick, Math.max(250, Number(pollMs) || 500));
      };
      timer = setTimeout(tick, 400);
      return () => {
        alive = false;
        if (timer) clearTimeout(timer);
      };
    }, [remoteEnabled, remoteUrl, remoteToken, deviceId, pollMs]);
    return h(
      ScrollView,
      { style: s.wrap, contentContainerStyle: s.scroll, keyboardShouldPersistTaps: "handled" },
      h(Text, { style: [s.label, { marginTop: 8, fontSize: 18 }] }, "Send local message"),
      h(Field, {
        label: "Target Channel ID",
        value: channelId,
        onChange: setChannelId,
        placeholder: "Channel or DM ID",
        numeric: true
      }),
      h(Field, {
        label: "Target User ID",
        value: userId,
        onChange: setUserId,
        placeholder: "User ID to imitate locally",
        numeric: true
      }),
      h(Field, {
        label: "Message content",
        value: content,
        onChange: setContent,
        placeholder: "Link or text that should appear in chat",
        multiline: true
      }),
      h(
        View,
        { style: s.row },
        h(Text, { style: s.rowLabel }, "Show embed preview"),
        h(Switch, {
          value: showEmbed,
          onValueChange: setShowEmbed,
          trackColor: { false: "#4e5058", true: "#23a55a" },
          thumbColor: "#f2f3f5"
        })
      ),
      h(Field, {
        label: "Embed image URL",
        value: imageUrl,
        onChange: setImageUrl,
        placeholder: "Main image for the embed"
      }),
      h(
        Text,
        { style: s.hint },
        "Only the image is injected. Title and description are built from the link's host, since no metadata is fetched locally."
      ),
      h(
        TouchableOpacity,
        { style: [s.btn, s.btnPrimary], onPress: onSend, activeOpacity: 0.8 },
        h(Text, { style: s.btnText }, "Send Message")
      ),
      h(
        TouchableOpacity,
        { style: [s.btn, s.btnSecondary], onPress: onReplay, activeOpacity: 0.8 },
        h(Text, { style: s.btnText }, "Replay cached local messages")
      ),
      h(
        TouchableOpacity,
        { style: [s.btn, s.btnDanger], onPress: onClear, activeOpacity: 0.8 },
        h(Text, { style: s.btnText }, "Clear cached local messages")
      ),
      status ? h(Text, { style: [s.status, status.ok ? s.ok : s.err] }, status.text) : null,
      h(
        Text,
        { style: s.note },
        "Messages stay on this device. They disappear on restart \u2014 replay from the cache to bring them back. Leave the user field empty to post as yourself."
      ),
      // ---- Remote control ----
      h(Text, { style: s.header }, "Remote control (optional)"),
      h(
        View,
        { style: s.row },
        h(Text, { style: s.rowLabel }, "Enable remote polling"),
        h(Switch, {
          value: remoteEnabled,
          onValueChange: setRemoteEnabled,
          trackColor: { false: "#4e5058", true: "#23a55a" },
          thumbColor: "#f2f3f5"
        })
      ),
      h(Field, {
        label: "Remote Server URL",
        value: remoteUrl,
        onChange: setRemoteUrl,
        placeholder: "http://<pc-ip>:31337"
      }),
      h(Field, {
        label: "Device ID",
        value: deviceId,
        onChange: setDeviceId,
        placeholder: "device-000000000000000000"
      }),
      h(Field, {
        label: "Auth token (optional)",
        value: remoteToken,
        onChange: setRemoteToken,
        placeholder: "Bearer token expected by your PC server",
        secret: true
      }),
      h(Field, {
        label: "Poll interval (ms)",
        value: pollMs,
        onChange: setPollMs,
        placeholder: "500",
        numeric: true
      }),
      h(
        Text,
        { style: s.hint },
        "Run the PC GUI server, then point the phone at it. The server queues actions and this plugin polls for them."
      ),
      h(
        TouchableOpacity,
        { style: [s.btn, s.btnSecondary], onPress: testRemote, activeOpacity: 0.8 },
        h(Text, { style: s.btnText }, "Test remote server")
      ),
      h(
        TouchableOpacity,
        { style: [s.btn, s.btnSecondary], onPress: loadFromPC, activeOpacity: 0.8 },
        h(Text, { style: s.btnText }, "Click to load messages from PC")
      ),
      remoteStatus ? h(Text, { style: [s.status, remoteStatus.ok ? s.ok : s.err] }, remoteStatus.text) : null,
      // ---- Cache list ----
      h(Text, { style: s.header }, "Cached local messages"),
      cache.length === 0 ? h(Text, { style: [s.hint, { marginTop: 8 }] }, "No cached local messages.") : cache.slice().reverse().map(
        (rec, i) => h(
          View,
          { key: rec.channelId + ":" + i + ":" + (rec.content || "").slice(0, 16), style: s.card },
          h(
            Text,
            { style: s.cardText, numberOfLines: 3, ellipsizeMode: "tail" },
            rec.content || "(embed image only)"
          ),
          h(
            Text,
            { style: s.cardMeta },
            "channel " + rec.channelId + (rec.userId ? " \xB7 user " + rec.userId : " \xB7 as you")
          )
        )
      )
    );
  }
  var settings = Panel;
  function onLoad() {
    import_plugin.storage.messages = Array.isArray(import_plugin.storage.messages) ? import_plugin.storage.messages : [];
    if (import_plugin.storage.showEmbed === void 0) import_plugin.storage.showEmbed = true;
    if (import_plugin.storage.channelId === void 0) import_plugin.storage.channelId = "";
    if (import_plugin.storage.userId === void 0) import_plugin.storage.userId = "";
    if (import_plugin.storage.content === void 0) import_plugin.storage.content = "";
    if (import_plugin.storage.imageUrl === void 0) import_plugin.storage.imageUrl = "";
    if (import_plugin.storage.remoteEnabled === void 0) import_plugin.storage.remoteEnabled = false;
    if (import_plugin.storage.remoteUrl === void 0) import_plugin.storage.remoteUrl = "";
    if (import_plugin.storage.remoteToken === void 0) import_plugin.storage.remoteToken = "";
    if (import_plugin.storage.pollMs === void 0) import_plugin.storage.pollMs = 500;
    if (import_plugin.storage.lastSeq === void 0) import_plugin.storage.lastSeq = 0;
    if (!import_plugin.storage.deviceId) import_plugin.storage.deviceId = makeDeviceId();
  }
  function onUnload() {
  }
  return __toCommonJS(index_exports);
})();
return $;})();
