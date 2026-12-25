// Turns the last results for both versions into the client report, report/index.html.
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { findings } from './findings.mjs';

const root = new URL('../', import.meta.url);
const readJson = async (path) => JSON.parse(await readFile(new URL(path, root), 'utf8'));

/** One entry per customer journey, with its result in each language and on each device. */
function readJourneys(results) {
  const journeys = new Map();
  const collect = (suite) => {
    for (const { tags, title, tests } of suite.specs ?? []) {
      const id = tags[0].replace('@', '');
      const about = tests[0].annotations.find((note) => note.type === 'journey').description;
      const journey = journeys.get(id) ?? { id, title, about, checks: {} };
      for (const test of tests) {
        const files = test.results.at(-1).attachments;
        journey.checks[test.projectName] = {
          passed: test.status === 'expected',
          screenshot: files.find((file) => file.name === 'screenshot')?.path,
        };
      }
      journeys.set(id, journey);
    }
    suite.suites?.forEach(collect);
  };
  results.suites.forEach(collect);
  return [...journeys.values()];
}

const failedOn = (journey) =>
  Object.keys(journey.checks).filter((where) => !journey.checks[where].passed);

/** The write-ups and the test results have to agree, or the report would be wrong. */
function checkAgainstFindings(journeys, retested) {
  const problems = [];
  const failed = journeys.filter((journey) => failedOn(journey).length);
  for (const { id, title } of failed) {
    if (!findings.some((finding) => finding.journey === id)) problems.push(`"${title}" failed but has no write-up`);
  }
  for (const { journey, title } of findings) {
    if (!failed.some(({ id }) => id === journey)) problems.push(`"${title}" has a write-up but no failed test`);
  }
  if (retested.length !== journeys.length) problems.push('Versions 1.0 and 1.1 didn’t run the same tests');
  for (const journey of retested) {
    if (failedOn(journey).length) problems.push(`"${journey.title}" still fails in version 1.1`);
  }
  if (problems.length) throw new Error(`The report wasn’t written:\n- ${problems.join('\n- ')}`);
}

const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
// Keeps Arabic words in the right order inside an English sentence.
const words = (value) =>
  esc(value).replace(/[\u0600-\u06FF]+(?: [\u0600-\u06FF]+)*/g, '<bdi lang="ar">$&</bdi>');

function page({ journeys, places, date, seconds, browser }) {
  const checks = journeys.flatMap((journey) => Object.values(journey.checks));
  const failed = checks.filter((check) => !check.passed).length;
  const byId = Object.fromEntries(journeys.map((journey) => [journey.id, journey]));
  const bugs = findings.map((finding, index) => ({
    ...finding,
    number: index + 1,
    where: failedOn(byId[finding.journey]),
  }));
  const onlyArabic = bugs.filter((bug) => bug.where.every((place) => place.startsWith('Arabic'))).length;

  const cell = (journey, place) => {
    const { number } = bugs.find((bug) => bug.journey === journey.id) ?? {};
    return journey.checks[place].passed
      ? '<td><span class="ok" role="img" aria-label="Passed"></span></td>'
      : `<td><a class="bad" href="#bug-${number}" aria-label="Failed, bug ${number}">${number}</a></td>`;
  };

  const bugPanel = (bug) => `<article id="bug-${bug.number}">
    <h3><span class="bad">${bug.number}</span> ${words(bug.title)}</h3>
    <p class="where"><strong>${bug.severity}</strong> · ${
      bug.where.length === places.length ? 'Both languages, desktop and phone' : bug.where.join(' and ')
    }</p>
    <div>
      <p class="impact">${words(bug.impact)}</p>
      <ol>${bug.steps.map((step) => `<li>${words(step)}</li>`).join('')}</ol>
      <dl>
        <dt>Expected</dt><dd>${words(bug.expected)}</dd>
        <dt>What happened</dt><dd>${words(bug.actual)}</dd>
        <dt>Likely cause</dt><dd>${words(bug.cause)}</dd>
      </dl>
    </div>
    <img src="screenshots/${bug.journey}.png"
      alt="${esc(`${bug.showFrom}, at the moment the test failed: ${bug.actual}`)}" loading="lazy">
  </article>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Sample Shop test report</title>
<meta name="claude:search" content="A sample software test report for a small Arabic and English online shop. It opens with the verdict, shows a grid of ten customer journeys tested in two languages on desktop and phone, then lists six bugs with screenshots, steps and likely causes. Also known as a QA report, bug report or test summary.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Noto+Sans+Arabic:wght@400;600&family=Space+Grotesk:wght@600&display=swap">
<style>
:root{color-scheme:light dark;--strip:light-dark(#1240e0,#1a3fc4);--bg:light-dark(#fff,#0a0d18);--zone:light-dark(#eef2ff,#121831);--panel:light-dark(#fff,#0a0d18);--ink:light-dark(#0b0d14,#eef1fb);--soft:light-dark(#4a5268,#a9b2cc);--line:light-dark(#cfd7f2,#2a3357);--bad:#d3261a;--ok:light-dark(#1240e0,#9db4ff)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
html{scroll-padding-top:16px}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 Inter,'Noto Sans Arabic','Segoe UI',system-ui,sans-serif;overflow-x:clip}
section,header,footer{padding-block:clamp(28px,4vw,56px);padding-inline:max(16px,calc(50vw - 600px))}
h1,h2,h3,.figure strong{font-family:'Space Grotesk','Noto Sans Arabic','Segoe UI',sans-serif;font-weight:600;line-height:1.08;margin:0;text-wrap:balance}
h1{font-size:clamp(34px,5vw,52px);margin-block:10px 16px}
h2{font-size:clamp(26px,3vw,34px)}
h3{font-size:clamp(21px,2.2vw,26px);line-height:1.2}
p{margin:0}
header{background:var(--strip);color:#fff;display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:24px 56px;align-items:end}
header p{max-width:62ch}
.lead{font-size:18px}
.note{border:1px solid rgb(255 255 255/.55);padding:14px 16px;font-size:14px}
.result{display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:32px 56px;align-items:stretch}
.result h2{margin-bottom:18px}
table{width:100%;border-collapse:collapse;table-layout:fixed}
th{font-weight:600;text-align:start}
thead th{font-size:14px;padding:4px;text-align:center}
tbody th{padding-block:9px;padding-inline-end:16px;border-top:1px solid var(--line)}
tbody small{display:block;font-weight:400;font-size:14px;color:var(--soft)}
td{border-top:1px solid var(--line);padding:3px;height:1px}
.run{width:86px}
.ok,td .bad{display:grid;place-items:center;height:100%;min-height:46px}
.ok{background:var(--zone)}
.ok::after{content:'';width:14px;height:7px;border:solid var(--ok);border-width:0 0 2.5px 2.5px;transform:translateY(-2px) rotate(-45deg)}
.bad{background:var(--bad);color:#fff;font-weight:600;text-decoration:none}
a.bad:hover{text-decoration:underline}
:focus-visible{outline:3px solid var(--ink);outline-offset:2px}
.figures{display:grid;align-content:space-between;gap:20px}
.figure{border-top:3px solid var(--ink);padding-top:12px}
.figure strong{display:block;font-size:44px}
.bugs{background:var(--zone)}
.bugs h2+p{margin-top:10px;max-width:66ch}
.list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,520px),1fr));gap:20px;margin-top:24px}
article{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,232px);gap:0 28px;align-content:start;background:var(--panel);border:1px solid var(--line);padding:clamp(18px,2.2vw,28px)}
h3,.where{grid-column:1/-1}
article>img{display:block;width:100%;height:auto;border:1px solid var(--line);margin-top:20px}
h3 .bad{display:inline-grid;place-items:center;width:1.5em;height:1.5em;font-size:.8em;margin-inline-end:6px;vertical-align:.08em}
.where{color:var(--soft);margin-top:8px}
.where strong{color:var(--ink)}
.impact{font-weight:600;font-size:18px;line-height:1.4;margin-top:14px}
ol{margin:14px 0;padding-inline-start:22px}
dl{margin:0;border-top:1px solid var(--line)}
dt{font-weight:600;padding-top:10px}
dd{margin:0}
footer{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:24px 56px}
footer h2{font-size:21px;margin-bottom:8px}
@media(max-width:860px){header,.result{grid-template-columns:minmax(0,1fr)}.figures{grid-template-columns:repeat(3,minmax(0,1fr));align-content:start}.figure{font-size:14px;line-height:1.35}.figure strong{font-size:32px;margin-bottom:4px}}
@media(max-width:560px){article{grid-template-columns:minmax(0,1fr)}article>img{max-width:280px;justify-self:center}.figures{gap:12px}.figure strong{font-size:23px;white-space:nowrap}tbody small{display:none}.run{width:58px}thead th{font-size:13px;padding:2px}tbody th{font-size:15px;padding-inline-end:8px}}
</style>
</head>
<body>
<header>
  <div>
    <p>Test report for Sample Shop, version 1.0 · ${date}</p>
    <h1>Fix ${bugs.length} bugs before releasing version 1.0</h1>
    <p class="lead">${words(bugs[0].impact)} Version 1.1 fixes all ${bugs.length} bugs and passed the same checks.</p>
  </div>
  <p class="note">This is a sample. The shop is a practice site and its bugs were planted on purpose. The results and screenshots come from real test runs.</p>
</header>

<section class="result">
  <div>
    <h2>What works and what doesn’t</h2>
    <table>
      <colgroup><col><col span="${places.length}" class="run"></colgroup>
      <thead>
        <tr><td rowspan="2" style="border:0"></td><th colspan="2" scope="colgroup">English</th><th colspan="2" scope="colgroup">Arabic</th></tr>
        <tr>${places.map((place) => `<th scope="col">${place.includes('phone') ? 'Phone' : 'Desktop'}</th>`).join('')}</tr>
      </thead>
      <tbody>
        ${journeys
          .map(
            (journey) => `<tr><th scope="row">${words(journey.title)}<small>${words(journey.about)}</small></th>${places
              .map((place) => cell(journey, place))
              .join('')}</tr>`,
          )
          .join('\n        ')}
      </tbody>
    </table>
  </div>
  <div class="figures">
    <p class="figure"><strong>${failed} of ${checks.length}</strong> checks failed. Red squares give the bug number.</p>
    <p class="figure"><strong>${onlyArabic} of ${bugs.length}</strong> bugs appear only in Arabic.</p>
    <p class="figure"><strong>${seconds} sec</strong> to run every check again after a change.</p>
  </div>
</section>

<section class="bugs">
  <h2>Fix these in this order</h2>
  <p>The most urgent bug comes first. Each screenshot was taken at the moment the test failed.</p>
  <div class="list">
  ${bugs.map(bugPanel).join('\n  ')}
  </div>
</section>

<footer>
  <div>
    <h2>What was covered</h2>
    <p>${journeys.length} customer journeys, each run in English and Arabic on a desktop screen and a phone-sized screen, in Chromium ${browser}. The phone is emulated.</p>
  </div>
  <div>
    <h2>What wasn’t</h2>
    <p>Safari and iPhones, real devices, heavy traffic and security. The shop takes cash on delivery, so there were no card payments to test.</p>
  </div>
</footer>
</body>
</html>
`;
}

export async function writeReport() {
  const [first, retest] = await Promise.all(
    ['1.0', '1.1'].map((version) => readJson(`results/${version}/results.json`)),
  );
  const journeys = readJourneys(first);
  checkAgainstFindings(journeys, readJourneys(retest));

  const { browsers } = await readJson('node_modules/playwright-core/browsers.json');
  const { browserVersion } = browsers.find((browser) => browser.name === 'chromium');

  const folder = new URL('report/', root);
  await rm(folder, { recursive: true, force: true });
  await mkdir(new URL('screenshots/', folder), { recursive: true });
  for (const { journey, showFrom } of findings) {
    const { screenshot } = journeys.find(({ id }) => id === journey).checks[showFrom];
    await copyFile(screenshot, new URL(`screenshots/${journey}.png`, folder));
  }

  const file = new URL('index.html', folder);
  await writeFile(
    file,
    page({
      journeys,
      places: first.config.projects.map((project) => project.name),
      date: new Date(first.stats.startTime).toLocaleDateString('en-GB', { dateStyle: 'long' }),
      seconds: Math.round(retest.stats.duration / 1000),
      browser: browserVersion.split('.')[0],
    }),
  );

  // A picture of the first screen, for the README.
  const browser = await chromium.launch();
  const preview = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
  await preview.goto(file.href);
  await preview.screenshot({ path: fileURLToPath(new URL('preview.png', folder)) });
  await browser.close();
  console.log(`The report is in ${fileURLToPath(file)}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await writeReport();
