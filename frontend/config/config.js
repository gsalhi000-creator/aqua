// ─── Variables globales partagées par tous les modules ────
var backendUrl   = (window.location.protocol.startsWith('http')) ? window.location.origin : 'http://localhost:3007';
var chatHistory  = [];
var isConnected  = false;
var dbMeta       = {};
var msgTimestamps = [];