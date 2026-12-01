const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const css = fs.readFileSync(path.join(root, "styles.css"), "utf8");

test("resume menus offer the current software and hardware resume PDFs", () => {
  const expectedSha256 = {
    "SetlurBhrugu_resume_software.pdf":
      "cc45063a356fe71809ad234c3c2477fe7b55afa37e653c479f4c486ca82ca5ea",
    "SetlurBhrugu_resume_hardware.pdf":
      "558505621f93134858245f4dfefa8796b84a8a95d914d4ac79767c4f74e8ca5c",
  };
  const menus = html.match(/<details class="resume-menu">[\s\S]*?<\/details>/g) || [];

  assert.equal(menus.length, 2, "Top bar and Contact should each have a resume menu");
  for (const menu of menus) {
    assert.match(menu, /<summary>Resume<\/summary>/);
    const links = [...menu.matchAll(/href="\.\/([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(links, Object.keys(expectedSha256), "Menu should list software, then hardware");
  }
  assert.doesNotMatch(html, /SetlurBhrugu_resume\.pdf/, "The retired single resume is still linked");

  for (const [file, sha256] of Object.entries(expectedSha256)) {
    for (const resumePath of [path.join(root, file), path.join(root, "resume", file)]) {
      const actualSha256 = crypto
        .createHash("sha256")
        .update(fs.readFileSync(resumePath))
        .digest("hex");

      assert.equal(actualSha256, sha256, `${resumePath} is not the supplied resume`);
    }
  }
});

test("GitHub profile links go to bhrugu-setlur, not the old username", () => {
  const profileLinks = html.match(/href="https:\/\/github\.com\/bhrugu-setlur"/g) || [];
  assert.equal(profileLinks.length, 2, "Top bar and Contact should link the profile");

  // Every file GitHub Pages serves, skipping repo-only folders.
  const skip = new Set([".git", "docs", "tests", "resume", "node_modules"]);
  const served = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (skip.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(html|js|css|svg)$/.test(entry.name)) served.push(full);
    }
  };
  walk(root);

  for (const file of served) {
    assert.doesNotMatch(fs.readFileSync(file, "utf8"), /bhrugusetlur-art/, `${file} links the old username`);
  }
});

test("contact section shows and opens the full LinkedIn profile URL", () => {
  const contactPanel = html.match(
    /<section class="panel" id="panel-contact"[\s\S]*?<\/section>/
  )?.[0];

  assert.ok(contactPanel, "Contact panel is missing");
  assert.match(
    contactPanel,
    /<a href="https:\/\/www\.linkedin\.com\/in\/bhrugu-setlur-931997348"[^>]*>https:\/\/www\.linkedin\.com\/in\/bhrugu-setlur-931997348<\/a>/
  );
});

test("VIP experience identifies Google Cloud Platform", () => {
  const experiencePanel = html.match(
    /<section class="panel" id="panel-experience"[\s\S]*?<\/section>/
  )?.[0];
  const vipEntry = experiencePanel?.match(
    /<h2>VIP: High Performance Computing at NYU<\/h2>[\s\S]*?<\/li>/
  )?.[0];

  assert.ok(vipEntry, "VIP experience entry is missing");
  assert.match(vipEntry, /Google Cloud Platform \(GCP\)/);
});

test("mobile About portrait is centered in its stacked layout", () => {
  const mobileStart = css.indexOf("@media (max-width: 820px)");
  const mobileEnd = css.indexOf("@media (max-width: 700px)", mobileStart);
  const mobileCss = css.slice(mobileStart, mobileEnd);
  const aboutPhotoRule = mobileCss.match(/\.about-photo\s*{([\s\S]*?)}/)?.[1];

  assert.notEqual(mobileStart, -1, "Mobile breakpoint is missing");
  assert.notEqual(mobileEnd, -1, "Next mobile breakpoint is missing");
  assert.ok(aboutPhotoRule, "Mobile About portrait rule is missing");
  assert.match(aboutPhotoRule, /display:\s*block;/);
  assert.match(aboutPhotoRule, /margin-inline:\s*auto;/);
});

test("Spherra, CPU, and Droop datasheets show their README animations", () => {
  const datasheets = html.match(/<article class="datasheet">[\s\S]*?<\/article>/g) || [];
  const expected = [
    "./images/spherra-transform-animation.svg",
    "./images/cpu-fpga-demo.gif",
    "./images/droop-edge-237-animation.svg",
  ];

  assert.equal(datasheets.length, 3);
  expected.forEach((src, i) => {
    assert.match(datasheets[i], new RegExp(`<figure class="datasheet-media">[\\s\\S]*src="${src}"`));
    assert.ok(fs.existsSync(path.join(root, src)), `${src} is missing`);
  });
});

test("projects chip exposes Mood Sorter as its sixth core", () => {
  const projectsButton = html.match(
    /<button class="block b-proj"[\s\S]*?<\/button>/
  )?.[0];

  assert.ok(projectsButton, "Projects chip button is missing");
  assert.equal((projectsButton.match(/<span class="core">/g) || []).length, 6);
  assert.match(projectsButton, /MOOD·SORT/);
});

test("projects chip leads with Spherra in place of the fencing rig", () => {
  const projectsButton = html.match(
    /<button class="block b-proj"[\s\S]*?<\/button>/
  )?.[0];
  const firstCore = projectsButton?.match(/<span class="core"><i>([^<]*)<\/i><\/span>/)?.[1];

  assert.equal(firstCore, "SPHERRA");
  assert.doesNotMatch(projectsButton, /FENCE·RIG/);
});

test("projects GPU grid gives all six cores equal-sized cells", () => {
  const projectsButton = html.match(
    /<button class="block b-proj"[\s\S]*?<\/button>/
  )?.[0];
  const gridRule = css.match(
    /\.cores-gpu\s*{[\s\S]*?grid-template-columns:\s*repeat\((\d+),\s*1fr\);[\s\S]*?grid-template-rows:\s*repeat\((\d+),\s*1fr\);[\s\S]*?}/
  );

  assert.ok(projectsButton, "Projects chip button is missing");
  assert.ok(gridRule, "Projects GPU grid dimensions are missing");

  const coreCount = (projectsButton.match(/<span class="core">/g) || []).length;
  const gridCells = Number(gridRule[1]) * Number(gridRule[2]);

  assert.equal(
    gridCells,
    coreCount,
    `${coreCount} equal cores require exactly ${coreCount} grid cells`
  );
  assert.doesNotMatch(
    css,
    /\.cores-gpu \.core:first-child\s*{[^}]*grid-area:/,
    "Projects grid must not give the first core a larger span"
  );
});

test("Spherra is the first project in the projects panel", () => {
  const projectsPanel = html.match(
    /<section class="panel" id="panel-projects"[\s\S]*?<\/section>/
  )?.[0];
  const firstArticle = projectsPanel?.match(/<article[\s\S]*?<\/article>/)?.[0];

  assert.ok(firstArticle, "Projects panel has no project articles");
  assert.match(firstArticle, /<h2>Spherra<\/h2>/);
  assert.match(firstArticle, /https:\/\/github\.com\/bhrugu-setlur\/spherra/);
});

test("Mood Sorter leads software projects with its repository and demo video", () => {
  const softwareIndex = html.indexOf('<p class="mono eyebrow-sub">Software</p>');
  const moodSorterIndex = html.indexOf("<h2>Mood Sorter</h2>");
  const lineLabIndex = html.indexOf("<h2>LineLab</h2>");
  const moodSorterArticleStart = html.lastIndexOf("<article", moodSorterIndex);
  const moodSorterArticleEnd = html.indexOf("</article>", moodSorterIndex);

  assert.notEqual(softwareIndex, -1, "Software subsection is missing");
  assert.notEqual(moodSorterIndex, -1, "Mood Sorter project is missing");
  assert.notEqual(lineLabIndex, -1, "LineLab project is missing");
  assert.ok(softwareIndex < moodSorterIndex && moodSorterIndex < lineLabIndex);
  assert.notEqual(moodSorterArticleStart, -1, "Mood Sorter article start is missing");
  assert.notEqual(moodSorterArticleEnd, -1, "Mood Sorter article end is missing");

  const moodSorterArticle = html.slice(moodSorterArticleStart, moodSorterArticleEnd);
  assert.match(
    moodSorterArticle,
    /https:\/\/github\.com\/bhrugu-setlur\/spotify-sorting/
  );
  assert.match(moodSorterArticle, /src="\.\/videos\/mood-sorter-demo\.mp4"/);
  assert.match(moodSorterArticle, /poster="\.\/images\/poster-mood-sorter-demo\.jpg"/);
  assert.ok(fs.existsSync(path.join(root, "videos/mood-sorter-demo.mp4")));
  assert.ok(fs.existsSync(path.join(root, "images/poster-mood-sorter-demo.jpg")));
});

test("Droop follows the CPU datasheet and has a core beside it on the projects chip", () => {
  const datasheets = html.match(/<article class="datasheet">[\s\S]*?<\/article>/g) || [];
  const droop = datasheets[2];

  assert.ok(droop, "Droop datasheet is missing");
  assert.match(droop, /<h2>Droop<\/h2>/);
  assert.match(droop, /href="https:\/\/github\.com\/bhrugu-setlur\/droop"/);
  assert.match(droop, /<dl class="spec-table">/);

  const projectsButton = html.match(
    /<button class="block b-proj"[\s\S]*?<\/button>/
  )?.[0];
  const cores = [
    ...(projectsButton || "").matchAll(/<span class="core"><i>([^<]*)<\/i><\/span>/g),
  ].map((m) => m[1]);

  assert.deepEqual(cores.slice(0, 3), ["SPHERRA", "CPU·RTL", "DROOP"]);
});
