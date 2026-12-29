import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const styleCssPath = path.resolve(__dirname, "../style.css");
const styleCss = fs.readFileSync(styleCssPath, "utf-8");
const indexHtmlPath = path.resolve(__dirname, "../index.html");
const indexHtml = fs.readFileSync(indexHtmlPath, "utf-8");

test("typography: brand fonts Cinzel and EveSansNeue remain registered and assigned", () => {
	assert.match(
		styleCss,
		/--font-heading:\s*["']Cinzel["']/,
		"Brand heading font Cinzel must remain registered in --font-heading",
	);
	assert.match(
		styleCss,
		/--font-body:\s*["']EveSansNeue["']/,
		"Brand body font EveSansNeue must remain registered in --font-body",
	);
});

function isBelowFontFloor(val, unit, minRem, minPx) {
	return (unit === "rem" && val < minRem) || (unit === "px" && val < minPx);
}

function findFontSizeViolations(cssText, minRem = 0.8125, minPx = 13) {
	const fontSizeRegex = /font-size:\s*([0-9.]+)(rem|px)/g;
	const violations = [];
	let match = fontSizeRegex.exec(cssText);

	while (match !== null) {
		const val = Number.parseFloat(match[1]);
		const unit = match[2];
		if (isBelowFontFloor(val, unit, minRem, minPx)) {
			violations.push(`${match[0]} (< ${unit === "rem" ? `${minRem}rem` : `${minPx}px`})`);
		}
		match = fontSizeRegex.exec(cssText);
	}

	return violations;
}

test("typography: minimum font size floor is at least 0.8125rem (13px)", () => {
	const violations = findFontSizeViolations(styleCss);
	assert.deepEqual(
		violations,
		[],
		`All explicit font-size rules must be >= 0.8125rem (13px). Violations: ${violations.join(", ")}`,
	);
});

function findClampViolations(cssText, minRem = 0.8125, minPx = 13) {
	const clampMatches = cssText.match(/clamp\(\s*([0-9.]+)(rem|px)[^)]+\)/g) || [];
	const violations = [];

	for (const clamp of clampMatches) {
		const match = clamp.match(/clamp\(\s*([0-9.]+)(rem|px)/);
		if (match && isBelowFontFloor(Number.parseFloat(match[1]), match[2], minRem, minPx)) {
			violations.push(clamp);
		}
	}

	return violations;
}

test("typography: header subtitle h2 clamp never drops below 0.8125rem", () => {
	const h2ClampMinViolations = findClampViolations(styleCss, 0.8125, 13);
	assert.deepEqual(
		h2ClampMinViolations,
		[],
		`Clamp minimum font-size rules must never drop below 0.8125rem (13px). Violations: ${h2ClampMinViolations.join(", ")}`,
	);
});

test("a11y: target size for manual jump toggle satisfies WCAG 2.5.8 (>= 24px)", () => {
	assert.match(
		styleCss,
		/\.btn-manual-toggle\s*\{[^}]*min-height:\s*(2[4-9]|[3-9][0-9])px/s,
		".btn-manual-toggle must specify min-height >= 24px for WCAG 2.5.8 target size",
	);
});

test("a11y: content text avoids opacity dilution", () => {
	// Check that legal-footer, input-hint, footer, and fee-breakdown placeholder do not use diluted opacity (0.45 or 0.5)
	assert.doesNotMatch(
		styleCss,
		/\.legal-footer\s+small\s*\{[^}]*opacity:\s*0\.[1-5]/s,
		".legal-footer small must not dilute text contrast with low opacity",
	);
	assert.doesNotMatch(
		styleCss,
		/\.input-hint\s*\{[^}]*opacity:\s*0\.[1-7]/s,
		".input-hint must not dilute text contrast with opacity < 0.8",
	);
	assert.doesNotMatch(
		styleCss,
		/\.fee-breakdown\.placeholder-active\s*\{[^}]*opacity:\s*0\.[1-5]/s,
		".fee-breakdown.placeholder-active must not dilute text contrast with low opacity",
	);
});

test("a11y: skip-link provides visible keyboard focus without outline: none", () => {
	assert.match(
		styleCss,
		/\.skip-link\s*\{[^}]*position:\s*fixed/s,
		".skip-link must declare position: fixed for viewport positioning",
	);
	assert.match(
		styleCss,
		/\.skip-link:(?:focus|focus-visible)\s*\{[^}]*outline:\s*2px\s+solid/s,
		".skip-link:focus must declare a visible 2px solid outline",
	);
	assert.doesNotMatch(
		styleCss,
		/\.skip-link:focus\s*\{[^}]*outline:\s*none/s,
		".skip-link:focus must not suppress focus outline with outline: none",
	);
});

test("a11y: volume preset buttons define aria-pressed attribute and authentic icons", () => {
	const presetMatches = indexHtml.match(/class="preset-btn"[^>]*aria-pressed="false"/g) || [];
	assert.equal(
		presetMatches.length,
		3,
		"All 3 preset buttons must declare initial aria-pressed='false'",
	);
	const iconMatches =
		indexHtml.match(/<svg class="btn-icon\s+icon-(?:freighter|dst|br)"\s+aria-hidden="true"/g) ||
		[];
	assert.equal(
		iconMatches.length,
		3,
		"All 3 preset buttons must embed semantic SVG icons with aria-hidden='true'",
	);
});

test("a11y: #thera_toggle is a semantic button with accessible focus and target size", () => {
	// 1. Semantic button in index.html
	assert.match(
		indexHtml,
		/<button\b[^>]*\bid=["']thera_toggle["'][^>]*>/s,
		"#thera_toggle must be a <button>",
	);
	assert.match(
		indexHtml,
		/<button\b[^>]*\btype=["']button["'][^>]*\bid=["']thera_toggle["'][^>]*>/s,
		'#thera_toggle must declare type="button"',
	);
	assert.match(
		indexHtml,
		/<button\b[^>]*\bid=["']thera_toggle["'][^>]*\baria-pressed=["']false["'][^>]*>/s,
		"#thera_toggle must initialize with aria-pressed attribute",
	);

	// 2. Minimum target size (WCAG 2.5.8 >= 24px)
	assert.match(
		styleCss,
		/\.btn-thera-toggle[^{]*\{[^}]*min-height:\s*(2[4-9]|[3-9][0-9])px/s,
		".btn-thera-toggle must specify min-height >= 24px for WCAG 2.5.8 target size",
	);

	// 3. Focus-visible indicator defined
	assert.match(
		styleCss,
		/\.btn-thera-toggle:focus-visible[^{]*\{[^}]*box-shadow:/s,
		".btn-thera-toggle:focus-visible must provide clear box-shadow focus indicator",
	);
});

test("seo-aeo: index.html defines valid JSON-LD schema with synchronized FAQPage", () => {
	const jsonLdMatch = indexHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/s);
	assert.ok(jsonLdMatch, "index.html must include a JSON-LD script tag");

	let schema;
	assert.doesNotThrow(() => {
		schema = JSON.parse(jsonLdMatch[1]);
	}, "JSON-LD content must parse cleanly without syntax errors");

	assert.equal(schema["@context"], "https://schema.org");
	assert.ok(Array.isArray(schema["@graph"]), "JSON-LD schema must use @graph structure");

	const faqEntity = schema["@graph"].find((item) => item["@type"] === "FAQPage");
	assert.ok(faqEntity, "JSON-LD @graph must contain an FAQPage entity");
	assert.ok(Array.isArray(faqEntity.mainEntity), "FAQPage must define mainEntity array");
	assert.equal(
		faqEntity.mainEntity.length,
		8,
		"FAQPage must contain exactly 8 structured Q&A pairs",
	);

	const theraDurationFaq = faqEntity.mainEntity.find(
		(q) => q.name === "What are the contract duration and expiration requirements?",
	);
	assert.ok(theraDurationFaq, "FAQPage schema must include contract duration requirements");
	assert.match(
		theraDurationFaq.acceptedAnswer.text,
		/1 Day to Accept and 1 Day to Complete/,
		"Accepted answer must state 1-day requirements for Thera contracts",
	);

	const webAppEntity = schema["@graph"].find((item) => item["@type"] === "WebApplication");
	assert.ok(webAppEntity, "JSON-LD @graph must contain a WebApplication entity");
	assert.equal(
		webAppEntity.dateModified,
		"2026-12-29",
		"dateModified must reflect current release date",
	);

	const webSiteEntity = schema["@graph"].find((item) => item["@type"] === "WebSite");
	assert.ok(webSiteEntity, "JSON-LD @graph must contain a WebSite entity");

	const serviceEntity = schema["@graph"].find((item) => item["@type"] === "Service");
	assert.ok(serviceEntity, "JSON-LD @graph must contain a Service entity");
	assert.ok(
		serviceEntity.areaServed.includes("Catch (EVE Online Region)"),
		"Service.areaServed must include Catch (EVE Online Region)",
	);

	const orgEntity = schema["@graph"].find((item) => item["@type"] === "Organization");
	assert.ok(orgEntity, "JSON-LD @graph must contain an Organization entity");
	assert.ok(
		orgEntity.sameAs.some((uri) => uri.includes("evewho.com")),
		"Organization.sameAs must include evewho.com citation",
	);
	assert.ok(
		orgEntity.parentOrganization?.url,
		"parentOrganization must include official alliance URL",
	);
	assert.equal(
		orgEntity.logo?.["@type"],
		"ImageObject",
		"Organization.logo must be a structured ImageObject",
	);
	assert.equal(
		serviceEntity.provider?.["@id"],
		orgEntity["@id"],
		"Service.provider must link to Organization @id",
	);
	assert.equal(
		webAppEntity.publisher?.["@id"],
		orgEntity["@id"],
		"WebApplication.publisher must link to Organization @id",
	);
	assert.equal(
		webSiteEntity.publisher?.["@id"],
		orgEntity["@id"],
		"WebSite.publisher must link to Organization @id",
	);

	const collateralFaq = faqEntity.mainEntity.find(
		(q) => q.name === "What are the collateral limits for courier contracts?",
	);
	assert.ok(collateralFaq, "FAQPage schema must include collateral limits");
	for (const phrase of ["10 Billion ISK", "5 Billion ISK", "50 Billion ISK", "Executive Review"]) {
		assert.ok(
			collateralFaq.acceptedAnswer.text.includes(phrase),
			`Collateral FAQ answer must include "${phrase}"`,
		);
	}

	const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../package.json"), "utf-8"));
	assert.match(
		webAppEntity.softwareVersion,
		/^\d+\.\d+\.\d+$/,
		"softwareVersion in JSON-LD must be a valid SemVer string",
	);
	assert.match(
		indexHtml,
		new RegExp(`<script type="module" src="app\\.js\\?v=${webAppEntity.softwareVersion}">`),
		"Entry script query string must match softwareVersion in JSON-LD",
	);
	assert.match(
		pkg.version,
		/^\d+\.\d+\.\d+$/,
		"package.json version must be a valid SemVer string",
	);
});

test("seo-aeo: visible FAQ questions match JSON-LD FAQPage question names", () => {
	const jsonLdMatch = indexHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/s);
	const schema = JSON.parse(jsonLdMatch[1]);
	const faqEntity = schema["@graph"].find((item) => item["@type"] === "FAQPage");

	const visibleQuestions = [
		...indexHtml.matchAll(/<summary class="faq-question">([^<]+)<\/summary>/g),
	].map((m) => m[1].trim());

	assert.equal(visibleQuestions.length, 8, "There must be 8 visible FAQ questions in index.html");
	for (const q of faqEntity.mainEntity) {
		assert.ok(
			visibleQuestions.includes(q.name),
			`Visible FAQs must include JSON-LD question: "${q.name}"`,
		);
	}
});

test("seo-aeo: metadata, sitemap.xml, and robots.txt satisfy technical SEO invariants", () => {
	assert.match(indexHtml, /<html\s+lang="en-GB">/, "html lang must match en-GB locale");
	assert.match(
		indexHtml,
		/<meta\s+name="robots"\s+content="index, follow, max-snippet:-1, max-image-preview:large"\s*\/>/s,
		"index.html must declare explicit robots meta directives",
	);

	const descMatch = indexHtml.match(/<meta\s+name="description"\s+content="([^"]+)"/s);
	assert.ok(descMatch, "index.html must declare a meta description");
	assert.ok(
		descMatch[1].length >= 120 && descMatch[1].length <= 160,
		`Meta description must be 120-160 chars (got ${descMatch[1].length})`,
	);

	const jsonLdMatch = indexHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/s);
	const schema = JSON.parse(jsonLdMatch[1]);
	const webAppEntity = schema["@graph"].find((item) => item["@type"] === "WebApplication");

	const sitemapXml = fs.readFileSync(path.resolve(__dirname, "../sitemap.xml"), "utf-8");
	const lastModMatch = sitemapXml.match(/<lastmod>([^<]+)<\/lastmod>/);
	assert.equal(
		lastModMatch?.[1],
		webAppEntity.dateModified,
		"sitemap.xml <lastmod> must match WebApplication.dateModified",
	);

	const robotsTxt = fs.readFileSync(path.resolve(__dirname, "../robots.txt"), "utf-8");
	for (const directive of [
		"User-agent: OAI-SearchBot",
		"User-agent: Claude-SearchBot",
		"User-agent: PerplexityBot",
		"Disallow: /test/",
		"Disallow: /scripts/",
		"Sitemap: https://vglgi.backb0ne.cloud/sitemap.xml",
	]) {
		assert.ok(robotsTxt.includes(directive), `robots.txt must include "${directive}"`);
	}
});

test("theming: dead dangerous route css custom properties are pruned", () => {
	assert.doesNotMatch(
		styleCss,
		/--warning-amber:/,
		"Unreferenced token --warning-amber must be pruned from style.css",
	);
	assert.doesNotMatch(
		styleCss,
		/--warning-glow:/,
		"Unreferenced token --warning-glow must be pruned from style.css",
	);
});

test("typography: legacy uncompressed otf font is not tracked or served", () => {
	const devJsPath = path.resolve(__dirname, "../dev.js");
	const devJs = fs.readFileSync(devJsPath, "utf-8");
	assert.doesNotMatch(devJs, /"\.otf"/, "dev.js must not register obsolete .otf MIME mapping");

	const otfPath = path.resolve(__dirname, "../evesansneue-regular.otf");
	assert.equal(fs.existsSync(otfPath), false, "evesansneue-regular.otf must be deleted from repo");
});

test("theming: interactive buttons define tactile press scaling and card has inner highlight", () => {
	assert.match(
		styleCss,
		/\.calculator-card\s*\{[^}]*box-shadow:[^}]*inset 0 1px 1px 0/s,
		".calculator-card must declare inset specular highlight for glassmorphism refraction",
	);
	assert.match(
		styleCss,
		/\.btn-copy:active\s*\{[^}]*scale\(0\.98\)/s,
		".btn-copy:active must include physical scale(0.98) press feedback",
	);
	assert.match(
		styleCss,
		/\.btn-clear:active\s*\{[^}]*scale\(0\.98\)/s,
		".btn-clear:active must include physical scale(0.98) press feedback",
	);
	assert.match(
		styleCss,
		/\.btn-mini-copy:active\s*\{[^}]*scale\(0\.98\)/s,
		".btn-mini-copy:active must include physical scale(0.98) press feedback",
	);
});

test("typography: headings declare balanced text-wrap and tightened tracking", () => {
	assert.match(
		styleCss,
		/h1\s*\{[^}]*letter-spacing:\s*0\.2em;/s,
		"h1 must declare tightened optical letter-spacing of 0.2em",
	);
	assert.match(
		styleCss,
		/h1\s*\{[^}]*text-wrap:\s*balance;/s,
		"h1 must declare text-wrap: balance to prevent orphaned titles",
	);
	assert.match(
		styleCss,
		/h2\s*\{[^}]*letter-spacing:\s*0\.18em;/s,
		"h2 must declare optical letter-spacing of 0.18em",
	);
	assert.match(
		styleCss,
		/h2\s*\{[^}]*text-wrap:\s*balance;/s,
		"h2 must declare text-wrap: balance",
	);
	assert.match(
		styleCss,
		/\.faq-question\s*\{[^}]*text-wrap:\s*pretty;/s,
		".faq-question must declare text-wrap: pretty for readable multiline wrapping",
	);
});

test("theming: input elements declare tinted placeholder and laser-etched focus glow", () => {
	assert.match(
		styleCss,
		/input\[type="text"\]::placeholder\s*\{[^}]*color:\s*hsl\(43,\s*20%,\s*55%\)/s,
		"input[type='text']::placeholder must declare warm tinted neutral color",
	);
	assert.match(
		styleCss,
		/input\[type="text"\]:focus\s*\{[^}]*outline-offset:\s*1px;/s,
		"input[type='text']:focus must specify 1px outline offset for crisp contrast",
	);
	assert.match(
		styleCss,
		/\.input-group:focus-within label\s*\{[^}]*text-shadow:[^}]*var\(--primary-gold-glow\)/s,
		".input-group:focus-within label must declare subtle glow text-shadow",
	);
});

test("theming: all css var() references resolve to defined custom properties", () => {
	const cssWithoutComments = styleCss.replace(/\/\*[\s\S]*?\*\//g, "");
	const defined = new Set(
		[...cssWithoutComments.matchAll(/(?:^|[;{\s])(--[a-z0-9-]+)\s*:/gi)].map((m) => m[1]),
	);
	const undefinedRefs = [
		...new Set(
			[...cssWithoutComments.matchAll(/var\(\s*(--[a-z0-9-]+)/gi)]
				.map((m) => m[1])
				.filter((name) => !defined.has(name)),
		),
	];
	assert.deepEqual(
		undefinedRefs,
		[],
		`All var() references in style.css must resolve to defined custom properties. Undefined: ${undefinedRefs.join(", ")}`,
	);
});
