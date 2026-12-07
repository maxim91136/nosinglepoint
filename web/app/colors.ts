// Data colours, shared between the 3D scene, charts and text marks.
// Sober and print-like: burnished amber for Bitcoin, steel blue for Tor,
// bone white for infrastructure that both networks share.
export const COLOR_BITCOIN = "#d9862f";
export const COLOR_TOR = "#5b8ce6";
// Third and fourth network. The four hues were checked for colour-vision
// deficiency (worst pair just above the 6 ΔE floor); every cluster and table
// also names its network, so colour is never the only cue.
export const COLOR_LIGHTNING = "#d8729f";
export const COLOR_NOSTR = "#2a9a7c";
// Cross-layer connection: an ASN that hosts both Bitcoin nodes and Tor
// relays, i.e. one company underneath two "independent" networks.
export const COLOR_LINK = "#ece9e1";
