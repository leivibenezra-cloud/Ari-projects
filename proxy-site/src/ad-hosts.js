// Ad, pop-up and ad-tracking networks that "המעבר" blocks inside proxied sites.
// A host is blocked when it is one of these or a subdomain of one (ads.example.com matches example.com).
// Only networks whose whole business is ads: blocking them should not break the sites themselves.
// Not here on purpose: YouTube's own ads (they come from youtube.com itself) and Google's video-ad SDK
// (imasdk.googleapis.com), which some players need in order to start at all.
export const AD_HOSTS = [
	// Google ads
	"doubleclick.net", "googlesyndication.com", "googleadservices.com", "googletagservices.com",
	"adservice.google.com", "2mdn.net",
	// Big display / header-bidding networks
	"adnxs.com", "adsrvr.org", "amazon-adsystem.com", "criteo.com", "criteo.net", "pubmatic.com",
	"rubiconproject.com", "openx.net", "casalemedia.com", "indexww.com", "smartadserver.com", "adform.net",
	"yieldmo.com", "sharethrough.com", "teads.tv", "33across.com", "media.net", "contextweb.com",
	"bidswitch.net", "sovrn.com", "lijit.com", "gumgum.com", "3lift.com", "triplelift.com", "adroll.com",
	"quantserve.com", "scorecardresearch.com", "moatads.com", "adsafeprotected.com", "doubleverify.com",
	"serving-sys.com", "flashtalking.com", "adblade.com", "undertone.com", "spotxchange.com", "spotx.tv",
	"springserve.com", "vidoomy.com", "primis.tech", "connatix.com", "aniview.com", "adsco.re",
	"ads-twitter.com", "adfox.ru", "an.yandex.ru",
	// "Recommended for you" link boxes
	"taboola.com", "outbrain.com", "revcontent.com", "mgid.com", "zergnet.com", "adskeeper.com",
	"adskeeper.co.uk",
	// Pop-up, pop-under and redirect networks (common on video and streaming sites)
	"popads.net", "popcash.net", "propellerads.com", "propellerclick.com", "exoclick.com", "exosrv.com",
	"magsrv.com", "realsrv.com", "juicyads.com", "trafficjunky.net", "trafficjunky.com", "trafficstars.com",
	"tsyndicate.com", "adsterra.com", "adsterratech.com", "highperformanceformat.com",
	"highperformancedisplayformat.com", "hilltopads.net", "hilltopads.com", "clickadu.com", "adcash.com",
	"admaven.com", "ad-maven.com", "a-ads.com", "coinzilla.com", "bitmedia.io", "onclickads.net",
	"onclkds.com", "popmyads.com", "galaksion.com", "monetag.com", "yllix.com", "adspyglass.com",
	"plugrush.com", "ero-advertising.com", "zeropark.com",
];

const SET = new Set(AD_HOSTS);
export function isAdHost(host) {
	let h = String(host || "").toLowerCase().replace(/\.$/, "");
	while (h.includes(".")) {
		if (SET.has(h)) return true;
		h = h.slice(h.indexOf(".") + 1);
	}
	return false;
}
