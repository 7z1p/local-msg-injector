// Local Message Injector — Enmity / Revenge (iOS + Android)
// Dispatches MESSAGE_CREATE straight into the client's Flux store.
// Nothing hits the network: no REST call, no gateway frame.
// Optional remote control: polls a PC queue server and injects its actions.

import { findByStoreName } from "@vendetta/metro";
import { React, ReactNative, FluxDispatcher } from "@vendetta/metro/common";
import { storage } from "@vendetta/plugin";

const h = React.createElement;
const { View, Text, TextInput, Switch, TouchableOpacity, ScrollView, StyleSheet } = ReactNative;

const DISCORD_EPOCH = 1420070400000n;
let seq = 0n;

const store = (name) => {
  try {
    return findByStoreName(name);
  } catch {
    return null;
  }
};

// Snowflake from now(), so the injected message sorts as newest.
function snowflake() {
  try {
    seq = (seq + 1n) & 0xfffn;
    const ms = BigInt(Date.now()) - DISCORD_EPOCH;
    return ((ms << 22n) | (1n << 17n) | (1n << 12n) | seq).toString();
  } catch {
    return Date.now().toString() + Math.floor(Math.random() * 1e6).toString().padStart(6, "0");
  }
}

function makeDeviceId() {
  let digits = "";
  for (let i = 0; i < 18; i++) digits += Math.floor(Math.random() * 10);
  return "device-" + digits;
}

// Real profile when the user is cached, synthesized one otherwise.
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
      avatar_decoration_data: u.avatarDecorationData || null,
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
    avatar_decoration_data: null,
  };
}

// Local embed: no metadata fetch, so the link's host becomes the title.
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
      url: link || undefined,
      title,
      description: link || undefined,
      color: 0x5865f2,
      image: { url: imageUrl, proxy_url: imageUrl, width: 400, height: 300 },
    },
  ];
}

function injectLocal({ channelId, userId, content, showEmbed, imageUrl }) {
  const cs = store("ChannelStore");
  const channel = cs && cs.getChannel(channelId);
  if (!channel) {
    throw new Error("Channel " + channelId + " not in cache. Open it once, then send.");
  }

  const id = snowflake();
  const ts = new Date().toISOString();
  const author = resolveUser(userId);
  const guildId = channel.guild_id ?? null;

  const message = {
    id,
    channel_id: channelId,
    guild_id: guildId,
    author,
    member: guildId
      ? {
          id: author.id,
          roles: [],
          nick: null,
          joined_at: ts,
          deaf: false,
          mute: false,
          flags: 0,
          pending: false,
          premium_since: null,
        }
      : null,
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
    channel_type: channel.type,
  };

  FluxDispatcher.dispatch({
    type: "MESSAGE_CREATE",
    channelId,
    message,
    optimistic: false,
    isPushNotification: false,
  });

  return message;
}

// Normalizes a queued action from the PC server into a cache record.
function normalizeAction(a) {
  const rec = {
    channelId: String(a.channelId || "").trim(),
    userId: String(a.userId || "").trim(),
    content: String(a.content || ""),
    showEmbed: a.showEmbed !== false,
    imageUrl: String(a.imageUrl || "").trim(),
  };
  if (!rec.channelId) throw new Error("Action missing channelId.");
  return rec;
}

async function remotePoll(base, deviceId, token, since) {
  const headers = token ? { Authorization: "Bearer " + token } : {};
  const res = await fetch(
    base + "/poll?device=" + encodeURIComponent(deviceId || "") + "&since=" + since,
    { headers },
  );
  if (!res.ok) throw new Error("HTTP " + res.status);
  const data = await res.json();
  return {
    reset: !!data.reset,
    actions: Array.isArray(data.actions) ? data.actions : [],
  };
}

async function remotePing(base, token) {
  const headers = token ? { Authorization: "Bearer " + token } : {};
  const res = await fetch(base + "/ping", { headers });
  if (!res.ok) throw new Error("HTTP " + res.status);
  return true;
}

const s = StyleSheet.create({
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
    borderColor: "#2b2d31",
  },
  inputMulti: { minHeight: 96, textAlignVertical: "top" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 20,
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
    marginTop: 8,
  },
  cardText: { color: "#dbdee1", fontSize: 15, fontWeight: "700", lineHeight: 19 },
  cardMeta: { color: "#949ba4", fontSize: 12, marginTop: 4 },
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
      selectionColor: "#5865f2",
    }),
  );
}

function Panel() {
  const [channelId, setChannelId] = React.useState(storage.channelId || "");
  const [userId, setUserId] = React.useState(storage.userId || "");
  const [content, setContent] = React.useState(storage.content || "");
  const [showEmbed, setShowEmbed] = React.useState(storage.showEmbed !== false);
  const [imageUrl, setImageUrl] = React.useState(storage.imageUrl || "");
  const [status, setStatus] = React.useState(null);

  const [remoteEnabled, setRemoteEnabled] = React.useState(!!storage.remoteEnabled);
  const [remoteUrl, setRemoteUrl] = React.useState(storage.remoteUrl || "");
  const [deviceId, setDeviceId] = React.useState(storage.deviceId || "");
  const [remoteToken, setRemoteToken] = React.useState(storage.remoteToken || "");
  const [pollMs, setPollMs] = React.useState(String(storage.pollMs || 500));
  const [remoteStatus, setRemoteStatus] = React.useState(null);

  const [cache, setCache] = React.useState(() =>
    Array.isArray(storage.messages) ? storage.messages.slice() : [],
  );

  const persist = (patch) => {
    Object.assign(storage, patch);
  };

  const say = (text, ok) => setStatus({ text, ok });
  const sayRemote = (text, ok) => setRemoteStatus({ text, ok });

  React.useEffect(() => {
    storage.remoteEnabled = remoteEnabled;
    storage.remoteUrl = remoteUrl;
    storage.deviceId = deviceId;
    storage.remoteToken = remoteToken;
    storage.pollMs = Math.max(250, Number(pollMs) || 500);
  }, [remoteEnabled, remoteUrl, deviceId, remoteToken, pollMs]);

  const pushCache = (rec) => {
    if (!Array.isArray(storage.messages)) storage.messages = [];
    storage.messages.push(rec);
    if (storage.messages.length > 200) storage.messages.splice(0, storage.messages.length - 200);
    setCache(storage.messages.slice());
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
        imageUrl: imageUrl.trim(),
      });
      persist({ channelId, userId, content, showEmbed, imageUrl });
      say("Sent locally as " + message.author.username + " — " + message.id, true);
    } catch (e) {
      say(String(e.message || e), false);
    }
  };

  const onReplay = () => {
    const list = Array.isArray(storage.messages) ? storage.messages : [];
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
    say("Replayed " + ok + (fail ? " — " + fail + " skipped (channel not cached)" : ""), ok > 0);
  };

  const onClear = () => {
    storage.messages = [];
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
    const sinceArg = Number(storage.lastSeq) || 0;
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
    storage.lastSeq = maxId;
    return { applied, failed };
  };

  const testRemote = async () => {
    sayRemote("Testing…", true);
    try {
      await remotePing(remoteBase(), remoteToken.trim());
      sayRemote("Server reachable.", true);
    } catch (e) {
      sayRemote("Unreachable: " + String(e.message || e), false);
    }
  };

  const loadFromPC = async () => {
    sayRemote("Loading…", true);
    try {
      const r = await pollRemote();
      sayRemote(
        "Loaded " + r.applied + " message(s)" + (r.failed ? " — " + r.failed + " skipped" : ""),
        r.applied > 0,
      );
    } catch (e) {
      sayRemote(String(e.message || e), false);
    }
  };

  React.useEffect(() => {
    if (!remoteEnabled) return undefined;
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
    // pollRemote reads current values through this closure; deps cover every
    // field it reads plus the poll interval.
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
      numeric: true,
    }),

    h(Field, {
      label: "Target User ID",
      value: userId,
      onChange: setUserId,
      placeholder: "User ID to imitate locally",
      numeric: true,
    }),

    h(Field, {
      label: "Message content",
      value: content,
      onChange: setContent,
      placeholder: "Link or text that should appear in chat",
      multiline: true,
    }),

    h(
      View,
      { style: s.row },
      h(Text, { style: s.rowLabel }, "Show embed preview"),
      h(Switch, {
        value: showEmbed,
        onValueChange: setShowEmbed,
        trackColor: { false: "#4e5058", true: "#23a55a" },
        thumbColor: "#f2f3f5",
      }),
    ),

    h(Field, {
      label: "Embed image URL",
      value: imageUrl,
      onChange: setImageUrl,
      placeholder: "Main image for the embed",
    }),

    h(
      Text,
      { style: s.hint },
      "Only the image is injected. Title and description are built from the link's host, since no metadata is fetched locally.",
    ),

    h(
      TouchableOpacity,
      { style: [s.btn, s.btnPrimary], onPress: onSend, activeOpacity: 0.8 },
      h(Text, { style: s.btnText }, "Send Message"),
    ),

    h(
      TouchableOpacity,
      { style: [s.btn, s.btnSecondary], onPress: onReplay, activeOpacity: 0.8 },
      h(Text, { style: s.btnText }, "Replay cached local messages"),
    ),

    h(
      TouchableOpacity,
      { style: [s.btn, s.btnDanger], onPress: onClear, activeOpacity: 0.8 },
      h(Text, { style: s.btnText }, "Clear cached local messages"),
    ),

    status
      ? h(Text, { style: [s.status, status.ok ? s.ok : s.err] }, status.text)
      : null,

    h(
      Text,
      { style: s.note },
      "Messages stay on this device. They disappear on restart — replay from the cache to bring them back. Leave the user field empty to post as yourself.",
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
        thumbColor: "#f2f3f5",
      }),
    ),

    h(Field, {
      label: "Remote Server URL",
      value: remoteUrl,
      onChange: setRemoteUrl,
      placeholder: "http://<pc-ip>:31337",
    }),

    h(Field, {
      label: "Device ID",
      value: deviceId,
      onChange: setDeviceId,
      placeholder: "device-000000000000000000",
    }),

    h(Field, {
      label: "Auth token (optional)",
      value: remoteToken,
      onChange: setRemoteToken,
      placeholder: "Bearer token expected by your PC server",
      secret: true,
    }),

    h(Field, {
      label: "Poll interval (ms)",
      value: pollMs,
      onChange: setPollMs,
      placeholder: "500",
      numeric: true,
    }),

    h(
      Text,
      { style: s.hint },
      "Run the PC GUI server, then point the phone at it. The server queues actions and this plugin polls for them.",
    ),

    h(
      TouchableOpacity,
      { style: [s.btn, s.btnSecondary], onPress: testRemote, activeOpacity: 0.8 },
      h(Text, { style: s.btnText }, "Test remote server"),
    ),

    h(
      TouchableOpacity,
      { style: [s.btn, s.btnSecondary], onPress: loadFromPC, activeOpacity: 0.8 },
      h(Text, { style: s.btnText }, "Click to load messages from PC"),
    ),

    remoteStatus
      ? h(Text, { style: [s.status, remoteStatus.ok ? s.ok : s.err] }, remoteStatus.text)
      : null,

    // ---- Cache list ----
    h(Text, { style: s.header }, "Cached local messages"),

    cache.length === 0
      ? h(Text, { style: [s.hint, { marginTop: 8 }] }, "No cached local messages.")
      : cache
          .slice()
          .reverse()
          .map((rec, i) =>
            h(
              View,
              { key: rec.channelId + ":" + i + ":" + (rec.content || "").slice(0, 16), style: s.card },
              h(
                Text,
                { style: s.cardText, numberOfLines: 3, ellipsizeMode: "tail" },
                rec.content || "(embed image only)",
              ),
              h(
                Text,
                { style: s.cardMeta },
                "channel " + rec.channelId + (rec.userId ? " · user " + rec.userId : " · as you"),
              ),
            ),
          ),
  );
}

export const settings = Panel;

export function onLoad() {
  storage.messages = Array.isArray(storage.messages) ? storage.messages : [];
  if (storage.showEmbed === undefined) storage.showEmbed = true;
  if (storage.channelId === undefined) storage.channelId = "";
  if (storage.userId === undefined) storage.userId = "";
  if (storage.content === undefined) storage.content = "";
  if (storage.imageUrl === undefined) storage.imageUrl = "";
  if (storage.remoteEnabled === undefined) storage.remoteEnabled = false;
  if (storage.remoteUrl === undefined) storage.remoteUrl = "";
  if (storage.remoteToken === undefined) storage.remoteToken = "";
  if (storage.pollMs === undefined) storage.pollMs = 500;
  if (storage.lastSeq === undefined) storage.lastSeq = 0;
  if (!storage.deviceId) storage.deviceId = makeDeviceId();
}

export function onUnload() {}
