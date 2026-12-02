import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium, webkit } from 'playwright';

const baseUrl = process.env.SONORA_BASE_URL || 'http://127.0.0.1:3000';
const artifactDir = process.env.SONORA_BROWSER_ARTIFACT_DIR || 'artifacts/browser';
const designScreenshotDir = process.env.SONORA_DESIGN_SCREENSHOT_DIR || '.design/projects-onboarding/screenshots';
const landingScreenshotDir = process.env.SONORA_LANDING_SCREENSHOT_DIR || '.design/landing-page/screenshots';
const browserName = process.env.SONORA_BROWSER || 'chromium';
if (!['chromium', 'webkit'].includes(browserName)) {
  throw new Error(`Unsupported SONORA_BROWSER ${browserName}; use chromium or webkit.`);
}
const browserType = browserName === 'webkit' ? webkit : chromium;
const server = spawn(process.execPath, ['scripts/dev.mjs'], {
  stdio: 'inherit',
  env: {
    ...process.env,
    HOST: '127.0.0.1',
    PORT: '8787',
    SONORA_AI_HOST: '127.0.0.1',
    SONORA_AI_PORT: '8787',
  },
});

let browser;
const pageErrors = [];
const consoleErrors = [];
const failedRequests = [];
let serverReady = false;

async function waitForServer() {
  const deadline = Date.now() + 45_000;
  let lastError;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) {
      throw new Error(`Sonora dev server exited with code ${server.exitCode}`);
    }
    try {
      const response = await fetch(baseUrl);
      if (response.ok) {
        serverReady = true;
        return;
      }
    } catch (error) {
      lastError = error;
    }
    await delay(500);
  }
  throw new Error(`Sonora did not become ready at ${baseUrl}: ${String(lastError || 'timeout')}`);
}

async function checkNoHorizontalOverflow(page, width) {
  const metrics = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    mains: Array.from(document.querySelectorAll('main'))
      .filter((element) => {
        const bounds = element.getBoundingClientRect();
        return bounds.width > 0 && bounds.height > 0;
      })
      .map((element) => {
        const bounds = element.getBoundingClientRect();
        const offenders = Array.from(element.querySelectorAll('*'))
          .filter((child) => {
            const rect = child.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0 && (
              rect.left < bounds.left - 1 ||
              rect.right > bounds.right + 1 ||
              child.scrollWidth > child.clientWidth + 4
            );
          })
          .slice(0, 12)
          .map((child) => {
            const rect = child.getBoundingClientRect();
            return {
              tag: child.tagName,
              className: typeof child.className === 'string' ? child.className.slice(0, 180) : '',
              scrollWidth: child.scrollWidth,
              clientWidth: child.clientWidth,
              left: Math.round(rect.left),
              right: Math.round(rect.right),
            };
          });
        return {
          scrollWidth: element.scrollWidth,
          clientWidth: element.clientWidth,
          offenders,
        };
      }),
  }));
  assert.ok(
    metrics.document <= metrics.viewport + 1,
    `Horizontal overflow at ${width}px: document=${metrics.document}px, viewport=${metrics.viewport}px`,
  );
  for (const [index, main] of metrics.mains.entries()) {
    assert.ok(
      main.scrollWidth <= main.clientWidth + 1,
      `Horizontal overflow inside main[${index}] at ${width}px: content=${main.scrollWidth}px, viewport=${main.clientWidth}px; elements=${JSON.stringify(main.offenders)}`,
    );
  }
}

async function assertControlInsideViewport(page, locator, label, width) {
  await locator.waitFor({ state: 'visible' });
  const bounds = await locator.boundingBox();
  assert.ok(bounds && bounds.width > 0 && bounds.height > 0,
    `${label} should have a measurable visible target at ${width}px`);
  assert.ok(bounds.x >= -1 && bounds.x + bounds.width <= width + 1,
    `${label} is clipped horizontally at ${width}px: x=${bounds.x}, width=${bounds.width}`);
}

async function revealLandingTagline(page) {
  await page.locator('#difference h2').scrollIntoViewIfNeeded();
  await page.waitForFunction(() => {
    const words = Array.from(document.querySelectorAll('#difference [data-tagline-word]'));
    return words.length > 0 && words.every((word) => word.classList.contains('is-visible'));
  }, null, { timeout: 5000 });
}

async function openGuidedTour(page) {
  const actionCluster = page.locator('.sonora-toolbar-actions').first();
  if (await actionCluster.count()) {
    const opacity = await actionCluster.evaluate((element) => Number.parseFloat(getComputedStyle(element).opacity));
    if (opacity < 0.95) {
      await page.locator('header.sonora-toolbar-shell').hover();
      await page.waitForFunction(() => {
        const element = document.querySelector('.sonora-toolbar-actions');
        return Boolean(element && Number.parseFloat(getComputedStyle(element).opacity) > 0.95);
      }, undefined, { timeout: 3_000 });
    }
  }
  const desktopTrigger = page.getByRole('button', { name: 'Start guided tour', exact: true });
  if (await desktopTrigger.isVisible()) {
    await desktopTrigger.click();
    return;
  }
  await page.getByRole('button', { name: 'Workspace menu', exact: true }).click();
  const menu = page.getByRole('menu', { name: 'Workspace navigation' });
  await menu.getByRole('menuitem', { name: 'Start guided tour', exact: true }).click();
}

async function assertTourControlTargets(dialog, viewportLabel) {
  const closeBounds = await dialog.getByRole('button', { name: 'Close tour' }).boundingBox();
  assert.ok(closeBounds && closeBounds.width >= 40 && closeBounds.height >= 40,
    `Tour close target at ${viewportLabel} is ${closeBounds?.width ?? 0}×${closeBounds?.height ?? 0}px; expected at least 40×40px`);
  const skipBounds = await dialog.getByRole('button', { name: 'Skip', exact: true }).boundingBox();
  assert.ok(skipBounds && skipBounds.height >= 44,
    `Tour Skip target at ${viewportLabel} is ${skipBounds?.height ?? 0}px high; expected at least 44px`);
}

try {
  await waitForServer();
  await mkdir(artifactDir, { recursive: true });
  await mkdir(designScreenshotDir, { recursive: true });
  await mkdir(landingScreenshotDir, { recursive: true });
  console.log(`Starting Sonora browser smoke checks in ${browserName}.`);
  browser = await browserType.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });

  page.on('pageerror', (error) => pageErrors.push(error.message));
  const appOrigin = new URL(baseUrl).origin;
  page.on('console', (message) => {
    const sourceUrl = message.location().url;
    if (message.type() === 'error' && (!sourceUrl || sourceUrl.startsWith(appOrigin))) {
      consoleErrors.push(message.text());
    }
  });
  page.on('requestfailed', (request) => {
    const url = request.url();
    if (url.startsWith(appOrigin)) {
      failedRequests.push({ url, error: request.failure()?.errorText || 'request failed' });
    }
  });

  await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 30_000 });
  await page.getByRole('heading', { level: 1 }).waitFor({ state: 'visible', timeout: 15_000 });
  assert.match(await page.title(), /Sonora/i);
  assert.match(await page.getByRole('heading', { level: 1 }).innerText(), /Mix with a reference/i);
  const landingStudioButton = page.locator('header').getByRole('button', { name: /Open the studio/ });
  await landingStudioButton.waitFor({ state: 'visible' });
  const landingButtonSurface = await landingStudioButton.evaluate((element) => {
    const style = getComputedStyle(element);
    return { backgroundImage: style.backgroundImage, boxShadow: style.boxShadow };
  });
  assert.equal(landingButtonSurface.boxShadow, 'none', 'Landing primary actions should not glow');
  assert.equal(await page.getByText('Illustrative view', { exact: true }).evaluate((element) =>
    Number.parseFloat(getComputedStyle(element).fontSize) >= 11),
    true, 'The product preview disclosure should be readable at normal viewport sizes');
  const landingBodyCopy = page.locator('#capabilities p.text-sm.leading-6').first();
  await landingBodyCopy.waitFor({ state: 'visible' });
  const landingBodyFontSize = await landingBodyCopy.evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize));
  assert.ok(landingBodyFontSize >= 14, `Landing explanatory copy is ${landingBodyFontSize}px; expected at least 14px`);
  assert.equal((await page.getByRole('heading', { level: 1 }).innerText()).replace(/\s+/g, ' ').trim(), 'Mix with a reference. Stay in control.');
  assert.equal(await page.locator('#capabilities article').count(), 5, 'The landing page should group related analysis and reference features into five clear capabilities');
  await page.getByText('Free plan includes local audio tools, analysis and exports. No payment required.', { exact: true }).waitFor({ state: 'visible' });
  await page.getByText('16 built-in processors', { exact: true }).waitFor({ state: 'visible' });
  assert.equal(await page.locator('main .section-label').count(), 0,
    'Landing headings should not repeat their meaning in tracked-cap eyebrow labels');
  assert.equal(await page.getByText('SESSION OVERVIEW', { exact: true }).count(), 0,
    'The illustrative product preview should use readable sentence-case labels');
  await checkNoHorizontalOverflow(page, 1440);
  await revealLandingTagline(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${artifactDir}/landing-desktop.png`, fullPage: true });
  await page.screenshot({ path: `${landingScreenshotDir}/landing-desktop-1440.png`, fullPage: true });

  const reducedMotionPage = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  await reducedMotionPage.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await reducedMotionPage.locator('#difference h2').scrollIntoViewIfNeeded();
  await reducedMotionPage.waitForFunction(() => {
    const words = Array.from(document.querySelectorAll('#difference [data-tagline-word]'));
    return words.length > 0 && words.every((word) => word.classList.contains('is-visible'));
  }, null, { timeout: 5000 });
  assert.equal(
    await reducedMotionPage.evaluate(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches),
    true,
    'The reduced-motion test page must actually emulate the visitor preference',
  );
  const reducedMotionTransitionMs = await reducedMotionPage.locator('#difference [data-tagline-word]').first()
    .evaluate((element) => Math.max(...getComputedStyle(element).transitionDuration.split(',').map((duration) => {
      const value = duration.trim();
      const amount = Number.parseFloat(value);
      return value.endsWith('ms') ? amount : amount * 1000;
    })));
  assert.ok(reducedMotionTransitionMs <= 0.01 + 0.000001,
    `The Landing tagline transition is ${reducedMotionTransitionMs}ms; expected at most 0.01ms for reduced motion`);
  await reducedMotionPage.close();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { level: 1 }).waitFor({ state: 'visible' });
  await checkNoHorizontalOverflow(page, 390);
  await revealLandingTagline(page);
  await page.evaluate(() => window.scrollTo(0, 0));

  await page.setViewportSize({ width: 360, height: 780 });
  await checkNoHorizontalOverflow(page, 360);
  await page.screenshot({ path: `${artifactDir}/landing-mobile-360.png`, fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  const mobileMenu = page.locator('header details');
  const menuSummary = mobileMenu.locator('summary');
  await menuSummary.waitFor({ state: 'visible' });
  const menuHeight = await menuSummary.evaluate((element) => element.getBoundingClientRect().height);
  assert.ok(menuHeight >= 44, `Mobile menu target is ${menuHeight}px; expected at least 44px`);

  const studioCta = page.locator('header').getByRole('button', { name: 'Studio', exact: true });
  await studioCta.waitFor({ state: 'visible' });
  const ctaHeight = await studioCta.evaluate((element) => element.getBoundingClientRect().height);
  assert.ok(ctaHeight >= 44, `Mobile Studio CTA is ${ctaHeight}px; expected at least 44px`);
  await page.screenshot({ path: `${artifactDir}/landing-mobile-390.png`, fullPage: true });
  await page.screenshot({ path: `${landingScreenshotDir}/landing-mobile-390.png`, fullPage: true });

  await menuSummary.click();
  const mobileNav = page.getByRole('navigation', { name: 'Website navigation' });
  await mobileNav.getByRole('link', { name: 'How it works' }).waitFor({ state: 'visible' });
  await mobileNav.getByRole('link', { name: 'How it works' }).click();
  assert.equal(new URL(page.url()).hash, '#workflow');
  assert.equal(await mobileMenu.getAttribute('open'), null, 'Mobile disclosure should close after in-page navigation');

  await page.evaluate(() => window.scrollTo(0, 0));
  await studioCta.click();
  await page.waitForURL('**/#studio');
  assert.equal(new URL(page.url()).hash, '#studio');

  // The dedicated Studio workspace intentionally owns its own header and hides
  // the global TopNavigation. Verify the Studio route above, then return to the
  // Dashboard at a desktop width before exercising the global workspace menu.
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`${baseUrl}#dashboard`, { waitUntil: 'domcontentloaded' });
  const primaryNavigation = page.getByRole('navigation', { name: 'Primary navigation' });
  await primaryNavigation.waitFor({ state: 'visible' });
  const disabledStudioLink = primaryNavigation.locator('button:disabled').filter({ hasText: 'Studio' });
  assert.equal(await disabledStudioLink.getAttribute('title'), 'Open a project first',
    'Disabled primary destinations should explain the missing project prerequisite');
  assert.equal(await disabledStudioLink.getAttribute('aria-label'), 'Studio, Open a project first',
    'Disabled primary destinations should expose the prerequisite to assistive technology');
  const scrollableLinks = primaryNavigation.locator('.sonora-primary-nav');
  const primaryNavBounds = await scrollableLinks.boundingBox();
  const firstPrimaryLink = scrollableLinks.locator('button').first();
  const firstPrimaryLinkBounds = await firstPrimaryLink.boundingBox();
  const workspaceMenuButton = primaryNavigation.getByRole('button', { name: 'Workspace menu', exact: true });
  await workspaceMenuButton.waitFor({ state: 'visible' });
  const workspaceMenuBounds = await workspaceMenuButton.boundingBox();
  const fullNavigationBounds = await primaryNavigation.boundingBox();
  const primaryNavMetrics = await scrollableLinks.evaluate((element) => ({
    scrollLeft: element.scrollLeft,
    scrollWidth: element.scrollWidth,
    clientWidth: element.clientWidth,
  }));
  const dashboardTitle = page.getByRole('heading', { name: 'Your studio', exact: true });
  const dashboardWorkflowHeading = page.getByRole('heading', { name: 'From first upload to final export', exact: true });
  await dashboardTitle.waitFor({ state: 'visible' });
  // Hover reveals the right-side toolbar actions; leaving the toolbar fades them out.
  const globalToolbar = page.locator('header.sonora-toolbar-shell');
  const globalActions = globalToolbar.locator('.sonora-toolbar-actions');
  await page.mouse.move(2, 2);
  await page.waitForFunction(() => {
    const element = document.querySelector('header.sonora-toolbar-shell .sonora-toolbar-actions');
    return Boolean(element && Number.parseFloat(getComputedStyle(element).opacity) < 0.05);
  }, undefined, { timeout: 3_000 });
  const leaveDuration = await globalActions.evaluate((element) => getComputedStyle(element).transitionDuration);
  assert.ok(leaveDuration.includes('1s'), `Toolbar return fade should be 1.0s; got ${leaveDuration}`);
  await globalToolbar.hover();
  await page.waitForFunction(() => {
    const element = document.querySelector('header.sonora-toolbar-shell .sonora-toolbar-actions');
    return Boolean(element && Number.parseFloat(getComputedStyle(element).opacity) > 0.95);
  }, undefined, { timeout: 3_000 });
  const enterDuration = await globalActions.evaluate((element) => getComputedStyle(element).transitionDuration);
  assert.ok(enterDuration.includes('1.8s'), `Toolbar reveal fade should be 1.8s; got ${enterDuration}`);
  await page.mouse.move(2, 2);
  await page.waitForFunction(() => {
    const element = document.querySelector('header.sonora-toolbar-shell .sonora-toolbar-actions');
    return Boolean(element && Number.parseFloat(getComputedStyle(element).opacity) < 0.05);
  }, undefined, { timeout: 3_000 });

  const dashboardProgress = page.getByRole('progressbar', { name: 'Project progress' });
  await dashboardProgress.waitFor({ state: 'visible' });
  assert.equal(await dashboardProgress.getAttribute('aria-valuemin'), '0');
  assert.equal(await dashboardProgress.getAttribute('aria-valuemax'), '4');
  assert.equal(await dashboardProgress.getAttribute('aria-valuenow'), '0');
  assert.equal(await dashboardProgress.getAttribute('aria-valuetext'), '0 of 4 milestones completed');
  assert.equal(await page.locator('main .section-label').count(), 0,
    'Dashboard headings should not repeat their meaning in tracked-cap eyebrow labels');
  assert.equal(await page.getByText('Spectral signature', { exact: true }).count(), 0,
    'The in-app Dashboard should not show a decorative spectrum that is not tied to the open project');
  const dashboardImport = page.getByRole('button', { name: 'Import your song', exact: true });
  const dashboardImportBounds = await dashboardImport.boundingBox();
  const importSurface = await dashboardImport.evaluate((element) => {
    const style = getComputedStyle(element);
    return { backgroundImage: style.backgroundImage, boxShadow: style.boxShadow };
  });
  assert.equal(importSurface.backgroundImage, 'none', 'Primary buttons should use a solid Sonora accent surface');
  assert.equal(importSurface.boxShadow, 'none', 'Primary buttons should not glow on dark surfaces');
  const dashboardWorkflowBounds = await dashboardWorkflowHeading.boundingBox();
  assert.ok(dashboardImportBounds && dashboardImportBounds.height >= 44,
    'The primary Dashboard import action should remain a comfortable touch target');
  assert.ok(dashboardWorkflowBounds && dashboardWorkflowBounds.y < 680,
    'The first workflow content should appear in the initial desktop viewport');
  await page.screenshot({ path: `${artifactDir}/dashboard-desktop.png`, fullPage: true });
  console.log('Primary navigation geometry:', JSON.stringify({
    viewport: await page.evaluate(() => ({ width: window.innerWidth, height: window.innerHeight })),
    header: await page.locator('header').first().boundingBox(),
    fullNavigation: fullNavigationBounds,
    scrollableLinks: primaryNavBounds,
    firstItem: firstPrimaryLinkBounds,
    workspaceMenu: workspaceMenuBounds,
    ...primaryNavMetrics,
  }));
  assert.ok(primaryNavBounds && firstPrimaryLinkBounds &&
    firstPrimaryLinkBounds.x >= primaryNavBounds.x - 1 &&
    firstPrimaryLinkBounds.x + firstPrimaryLinkBounds.width <= primaryNavBounds.x + primaryNavBounds.width + 1,
    'The first primary navigation item should be fully visible inside its scroll viewport');
  assert.ok(primaryNavMetrics.scrollWidth <= primaryNavMetrics.clientWidth + 1,
    'All primary navigation items should fit at the 1440px desktop viewport without clipping or hidden horizontal scrolling');
  assert.ok(fullNavigationBounds && workspaceMenuBounds &&
    workspaceMenuBounds.x >= fullNavigationBounds.x - 1 &&
    workspaceMenuBounds.x + workspaceMenuBounds.width <= fullNavigationBounds.x + fullNavigationBounds.width + 1,
    'The Workspace navigation control should remain fully visible outside the scrollable links');
  await checkNoHorizontalOverflow(page, 1440);

  const moreButton = page.getByRole('button', { name: 'Workspace menu', exact: true });
  await moreButton.waitFor({ state: 'visible', timeout: 15_000 });
  await moreButton.click();
  const moreMenu = page.getByRole('menu', { name: 'Workspace navigation' });
  await moreMenu.waitFor({ state: 'visible' });
  const disabledPresetLink = moreMenu.locator('button:disabled').filter({ hasText: 'Preset Library' });
  assert.equal(await disabledPresetLink.getAttribute('title'), 'Open a project first',
    'Disabled Workspace-menu destinations should explain the missing project prerequisite');
  assert.equal(await disabledPresetLink.getAttribute('aria-label'), 'Preset Library, open a project first',
    'Disabled Workspace-menu destinations should expose the prerequisite to assistive technology');
  const menuItems = moreMenu.locator('[role^="menuitem"]:not(:disabled)');
  assert.ok(await menuItems.count() > 1, 'Workspace menu should contain multiple keyboard-accessible items');
  await page.keyboard.press('ArrowDown');
  const focusedRole = await page.evaluate(() => document.activeElement?.getAttribute('role'));
  assert.ok(focusedRole?.startsWith('menuitem'), `Expected a focused menu item after ArrowDown; got ${focusedRole}`);
  await page.keyboard.press('Escape');
  await moreMenu.waitFor({ state: 'detached' });
  assert.equal(await moreButton.evaluate((element) => element === document.activeElement), true, 'Escape should restore focus to the Workspace menu trigger');

  // Clear the focus retained by the preceding keyboard test so screenshots show the resting state.
  await moreButton.evaluate((element) => element.blur());

  // Capture the full app Dashboard at product-relevant responsive widths, not just the landing page.
  for (const breakpoint of [
    { width: 768, height: 1024, suffix: 'tablet-768' },
    { width: 390, height: 844, suffix: 'mobile-390' },
  ]) {
    await page.setViewportSize({ width: breakpoint.width, height: breakpoint.height });
    await page.goto(`${baseUrl}#dashboard`, { waitUntil: 'domcontentloaded' });
    await dashboardTitle.waitFor({ state: 'visible' });
    await dashboardWorkflowHeading.waitFor({ state: 'visible' });
    await checkNoHorizontalOverflow(page, breakpoint.width);
    const importBounds = await page.getByRole('button', { name: 'Import your song', exact: true }).boundingBox();
    assert.ok(importBounds && importBounds.x >= 0 &&
      importBounds.x + importBounds.width <= breakpoint.width + 1 &&
      importBounds.height >= 44,
      `Dashboard import action should fit and remain tappable at ${breakpoint.width}px`);
    await page.screenshot({
      path: `${artifactDir}/dashboard-${breakpoint.suffix}.png`,
      fullPage: true,
    });
  }

  // Pricing is a commercial-model preview. Capture it at real desktop and mobile widths.
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`${baseUrl}#plans`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'Make room for your next record.', exact: true, level: 1 }).waitFor({ state: 'visible' });
  await page.getByRole('heading', { name: 'Straightforward plans', exact: true }).waitFor({ state: 'visible' });
  assert.equal(await page.getByText('Most popular', { exact: true }).count(), 0,
    'Pricing must not imply a popularity ranking without observed customer data');
  await page.getByText('Illustrative launch pricing in euros. Final limits and VAT presentation should be confirmed before launch.', { exact: true }).waitFor({ state: 'visible' });
  await page.getByText('Prices are proposed, not yet live offers. Confirm applicable VAT and terms before taking payments.', { exact: true }).waitFor({ state: 'visible' });
  await page.getByText('Plan differences currently apply to connected AI usage only.', { exact: false }).waitFor({ state: 'visible' });
  const planSection = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Straightforward plans', exact: true }) });
  assert.equal(await planSection.locator('article').count(), 4, 'The pricing preview should show the four documented plans');
  const creatorCard = planSection.locator('article').filter({ has: page.getByRole('heading', { name: 'Creator', exact: true }) });
  const annualCreatorPrice = await creatorCard.locator('.text-3xl').innerText();
  await page.getByRole('button', { name: 'Monthly', exact: true }).click();
  const monthlyCreatorPrice = await creatorCard.locator('.text-3xl').innerText();
  assert.notEqual(annualCreatorPrice, monthlyCreatorPrice, 'Monthly and yearly price views should show their respective proposal values');
  await page.getByRole('button', { name: 'Yearly · 2 months free', exact: true }).click();
  await checkNoHorizontalOverflow(page, 1440);
  await page.screenshot({ path: `${artifactDir}/plans-desktop.png`, fullPage: true });
  await planSection.locator('article').first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${artifactDir}/plans-cards-desktop.png` });

  await page.setViewportSize({ width: 390, height: 844 });
  await checkNoHorizontalOverflow(page, 390);
  // The app shell's main element is its scroll container. Reset it explicitly:
  // WebKit can preserve the desktop card scroll position across a viewport resize.
  const mobileMain = page.locator('main');
  await mobileMain.evaluate((element) => { element.scrollTop = 0; });
  await mobileMain.getByRole('heading', { name: 'Straightforward plans', exact: true }).waitFor({ state: 'visible' });
  const mobilePlanSection = page.locator('section').filter({
    has: page.getByRole('heading', { name: 'Straightforward plans', exact: true }),
  });
  await mobilePlanSection.locator('article').first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${artifactDir}/plans-mobile-390.png`, fullPage: true });
  await mobilePlanSection.locator('article').first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${artifactDir}/plans-cards-mobile-390.png` });

  for (const width of [768, 1024, 1280, 1440]) {
    const height = width === 768 ? 1024 : width === 1280 ? 800 : 1000;
    await page.setViewportSize({ width, height });
    await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { level: 1 }).waitFor({ state: 'visible' });
    await checkNoHorizontalOverflow(page, width);
    if (width === 768 || width === 1280) {
      await revealLandingTagline(page);
      await page.evaluate(() => window.scrollTo(0, 0));
      const suffix = width === 768 ? 'tablet-768' : 'desktop-1280';
      await page.screenshot({ path: `${landingScreenshotDir}/landing-${suffix}.png`, fullPage: true });
    }
  }
  await page.getByRole('link', { name: 'Capabilities' }).waitFor({ state: 'visible' });

  // Exercise the real Studio in an isolated browser profile. The project and
  // test track are local to this CI browser context and are never uploaded.
  await page.goto(`${baseUrl}#projects`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'Projects' }).waitFor({ state: 'visible' });
  const primaryToolbar = page.locator('[data-sonora-toolbar="primary"]');
  const toolbarMetrics = await primaryToolbar.evaluate((element) => ({
    overflowX: getComputedStyle(element).overflowX,
    justifyContent: getComputedStyle(element).justifyContent,
    scrollWidth: element.scrollWidth,
    clientWidth: element.clientWidth,
  }));
  assert.equal(toolbarMetrics.overflowX, 'hidden', 'Primary navigation must not show a horizontal scrollbar');
  assert.equal(toolbarMetrics.justifyContent, 'center', 'Primary navigation icons should be centered before More');
  assert.ok(toolbarMetrics.scrollWidth <= toolbarMetrics.clientWidth + 1, 'Primary navigation must fit without scrolling');
  const projectStartBounds = await page.locator('[data-project-empty-panel]').boundingBox();
  const projectsMainBounds = await page.locator('main').boundingBox();
  assert.ok(projectStartBounds && projectsMainBounds, 'The empty Projects card and main region should have measurable bounds');
  const cardCenterY = projectStartBounds.y + projectStartBounds.height / 2;
  const mainCenterY = projectsMainBounds.y + projectsMainBounds.height / 2;
  assert.ok(Math.abs(cardCenterY - mainCenterY) <= 3,
    `Empty Projects card should be vertically centered: card center=${cardCenterY}px, main center=${mainCenterY}px`);
  await page.getByRole('button', { name: 'Import a song', exact: true }).waitFor({ state: 'visible' });
  await openGuidedTour(page);
  const firstRunTour = page.getByRole('dialog');
  await firstRunTour.getByRole('heading', { name: 'Start your first project', exact: true }).waitFor({ state: 'visible' });
  await assertTourControlTargets(firstRunTour, '1440px desktop');
  assert.match(await firstRunTour.innerText(), /Step 1 \/ 1/i,
    'An empty Projects workspace should show only the first-value onboarding step');
  assert.equal(
    await page.locator('[data-tour="projects-create"]').getByRole('button', { name: 'Import a song', exact: true }).count(),
    1,
    'The first-run spotlight target should contain the primary Import a song action',
  );
  assert.equal(await page.getByRole('searchbox', { name: 'Search projects' }).count(), 0,
    'An empty Projects workspace should not show a search field with no projects to search');
  assert.equal(await page.getByRole('button', { name: 'New project', exact: true }).count(), 0,
    'An empty Projects workspace should not duplicate Create blank project with a header New project action');
  await page.screenshot({ path: `${artifactDir}/projects-first-run-tour.png`, fullPage: true });
  await firstRunTour.getByRole('button', { name: 'Finish', exact: true }).click();
  await firstRunTour.waitFor({ state: 'detached' });

  // Design-review evidence: capture the empty Projects state and its first-run
  // tour at the required mobile, tablet, and desktop breakpoints.
  const onboardingReviewBreakpoints = [
    { width: 375, height: 812, suffix: 'mobile-375' },
    { width: 768, height: 1024, suffix: 'tablet-768' },
    { width: 1280, height: 800, suffix: 'desktop-1280' },
  ];
  for (const breakpoint of onboardingReviewBreakpoints) {
    await page.setViewportSize({ width: breakpoint.width, height: breakpoint.height });
    await checkNoHorizontalOverflow(page, breakpoint.width);
    await page.screenshot({
      path: `${designScreenshotDir}/review-projects-empty-${breakpoint.suffix}.png`,
      fullPage: true,
    });
    await openGuidedTour(page);
    const responsiveTour = page.getByRole('dialog');
    await responsiveTour.getByRole('heading', { name: 'Start your first project', exact: true }).waitFor({ state: 'visible' });
    await assertTourControlTargets(responsiveTour, `${breakpoint.width}px viewport`);
    await page.screenshot({
      path: `${designScreenshotDir}/review-projects-tour-${breakpoint.suffix}.png`,
      fullPage: true,
    });
    await responsiveTour.getByRole('button', { name: 'Finish', exact: true }).click();
    await responsiveTour.waitFor({ state: 'detached' });
    if (breakpoint.width === 375) {
      const workspaceTrigger = page.getByRole('button', { name: 'Workspace menu', exact: true });
      assert.equal(await workspaceTrigger.evaluate((element) => element === document.activeElement), true,
        'Closing the mobile guided tour should restore focus to the Workspace menu trigger');
    }
  }

  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole('button', { name: 'Create blank project', exact: true }).click();
  await page.waitForURL('**/#studio');

  // The Studio toolbar reveals right-side actions on hover; Search opens the shared command palette.
  await page.locator('header.sonora-toolbar-shell').hover();
  await page.waitForFunction(() => Number.parseFloat(getComputedStyle(document.querySelector('.sonora-toolbar-actions')).opacity) > 0.95, undefined, { timeout: 3_000 });
  await page.getByRole('button', { name: 'Search Sonora', exact: true }).click();
  await page.getByRole('combobox', { name: 'Search Sonora navigation' }).waitFor({ state: 'visible' });
  await page.keyboard.press('Escape');
  await page.getByRole('dialog', { name: 'Search Sonora' }).waitFor({ state: 'detached' });

  // Fresh installations use Beginner mode. Existing explicit Engineer preferences are preserved.
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('heading', { name: 'Settings', exact: true, level: 1 }).waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Interface', exact: true }).click();
  const beginnerMode = page.getByRole('button', { name: /^Beginner\b/ });
  assert.equal(await beginnerMode.getAttribute('aria-pressed'), 'true',
    'A fresh Sonora installation should start in Beginner mode');
  await page.getByRole('button', { name: /^Engineer\b/ }).click();
  await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('button', { name: 'Studio', exact: true }).click();
  await page.waitForURL('**/#studio');

  // Studio has a direct Mastering destination and a fullscreen affordance.
  await page.locator('header.sonora-toolbar-shell').hover();
  await page.getByRole('button', { name: 'Enter full screen', exact: true }).waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Mastering', exact: true }).click();
  await page.getByRole('heading', { name: 'Mastering', exact: true, level: 1 }).waitFor({ state: 'visible' });

  // Exercise real DSP controls through the actual processor store in both Chromium and WebKit.
  const addDspProcessor = page.getByRole('button', { name: '+ Processor', exact: true });
  await addDspProcessor.click();
  const compressorPicker = page.getByRole('dialog', { name: 'Add processor' });
  await compressorPicker.getByRole('button', { name: /^Compressor\b/ }).click();
  const compressorRatio = page.locator('[data-dsp-control="knob"][data-dsp-param="ratio"]');
  await compressorRatio.waitFor({ state: 'visible' });
  assert.equal(await page.locator('[data-dsp-graph="compressor-transfer"]').count(), 1,
    'The compressor transfer graph should be present and connected to its current parameters');
  assert.match(await compressorRatio.getAttribute('title'), /Compressor/,
    'The rotary control tooltip should explain the processor and its parameter range');
  await compressorRatio.scrollIntoViewIfNeeded();
  const ratioBeforeDrag = Number(await compressorRatio.getAttribute('aria-valuenow'));
  const ratioBounds = await compressorRatio.boundingBox();

  assert.equal(await compressorRatio.getAttribute('aria-orientation'), 'vertical',
    'A rotary control should announce its vertical drag direction');
  assert.ok(ratioBounds && ratioBounds.width >= 44 && ratioBounds.height >= 44,
    'A rotary control should provide a touch-sized hit target');
  await page.mouse.move(ratioBounds.x + ratioBounds.width / 2, ratioBounds.y + ratioBounds.height / 2);
  await page.mouse.down();
  await page.mouse.move(ratioBounds.x + ratioBounds.width / 2, ratioBounds.y + ratioBounds.height / 2 - 20, { steps: 3 });
  await page.mouse.up();
  const ratioAfterDrag = Number(await compressorRatio.getAttribute('aria-valuenow'));
  assert.notEqual(ratioAfterDrag, ratioBeforeDrag, 'Pointer dragging should change the real compressor parameter');
  await compressorRatio.focus();
  const ratioBeforeKey = Number(await compressorRatio.getAttribute('aria-valuenow'));
  await page.keyboard.press('ArrowRight');
  const ratioAfterKey = Number(await compressorRatio.getAttribute('aria-valuenow'));
  assert.ok(ratioAfterKey > ratioBeforeKey, 'Arrow keys should increase a focused DSP knob');
  const ratioExactInput = page.locator('[data-dsp-value-input="ratio"]');
  await ratioExactInput.fill('4.2');
  await ratioExactInput.press('Enter');
  await page.waitForFunction(() => {
    const control = document.querySelector('[data-dsp-control="knob"][data-dsp-param="ratio"]');
    return Boolean(control && Number(control.getAttribute('aria-valuenow')) === 4.2);
  }, undefined, { timeout: 3_000 });
  assert.equal(Number(await compressorRatio.getAttribute('aria-valuenow')), 4.2,
    'Exact numeric entry should update the controlled DSP parameter');
  const makeupFader = page.locator('[data-dsp-control="fader"][data-dsp-param="makeup"]');
  const makeupGroup = page.locator('details').filter({ has: makeupFader }).first();
  if (await makeupGroup.getAttribute('open') === null) {
    await makeupGroup.locator('summary').click();
  }
  await makeupFader.waitFor({ state: 'visible' });
  assert.equal(await makeupFader.getAttribute('aria-orientation'), 'vertical',
    'Level parameters should use accessible vertical faders');
  const makeupBounds = await makeupFader.boundingBox();
  assert.ok(makeupBounds && makeupBounds.width >= 40 && makeupBounds.height >= 44,
    'A vertical fader should provide a touch-sized hit target');
  const makeupBeforeDrag = Number(await makeupFader.getAttribute('aria-valuenow'));
  await page.mouse.move(makeupBounds.x + makeupBounds.width / 2, makeupBounds.y + makeupBounds.height / 2);
  await page.mouse.down();
  await page.mouse.move(makeupBounds.x + makeupBounds.width / 2, makeupBounds.y + makeupBounds.height / 2 - 20, { steps: 3 });
  await page.mouse.up();
  assert.notEqual(Number(await makeupFader.getAttribute('aria-valuenow')), makeupBeforeDrag,
    'Pointer dragging should change the real fader parameter');
  await makeupFader.focus();
  const makeupBeforeKey = Number(await makeupFader.getAttribute('aria-valuenow'));
  await page.keyboard.press('ArrowUp');
  assert.ok(Number(await makeupFader.getAttribute('aria-valuenow')) > makeupBeforeKey,
    'Arrow keys should operate vertical faders');
  await makeupFader.dblclick();
  assert.equal(Number(await makeupFader.getAttribute('aria-valuenow')), 0,
    'Double-click should restore a fader to its actual DSP default');
  assert.equal(await makeupFader.getAttribute('data-dsp-automated'), 'false',
    'A base parameter without an enabled lane should not be marked automated');

  await addDspProcessor.click();
  const dynamicEqPicker = page.getByRole('dialog', { name: 'Add processor' });
  await dynamicEqPicker.getByRole('button', { name: /Dynamic EQ/ }).click();
  const dynamicEqPreset = page.getByRole('combobox', { name: 'Dynamic EQ starting point' });
  await dynamicEqPreset.selectOption({ label: 'Vocal harshness' });
  const dynamicEqThreshold = page.locator('[data-dsp-control="knob"][data-dsp-param="b0_threshold"]');
  await dynamicEqThreshold.waitFor({ state: 'visible' });
  assert.equal(Number(await dynamicEqThreshold.getAttribute('aria-valuenow')), -28,
    'Applying a Dynamic EQ preset should immediately update the connected control value');
  const dynamicEqRatio = page.locator('[data-dsp-control="knob"][data-dsp-param="b0_ratio"]');
  assert.equal(await dynamicEqRatio.count(), 1,
    'Engineer mode should expose the advanced Dynamic EQ ratio parameter');
  const dynamicEqRatioBeforeModeChange = await dynamicEqRatio.getAttribute('aria-valuenow');

  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('heading', { name: 'Settings', exact: true, level: 1 }).waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Interface', exact: true }).click();
  await page.getByRole('button', { name: /^Beginner\b/ }).click();
  await page.getByRole('button', { name: 'Mastering', exact: true }).click();
  await page.getByRole('heading', { name: 'Mastering', exact: true, level: 1 }).waitFor({ state: 'visible' });
  assert.equal(await page.locator('[data-dsp-control="knob"][data-dsp-param="b0_ratio"]').count(), 0,
    'Beginner mode should hide advanced DSP controls');
  assert.equal(await page.getByRole('heading', { name: 'A/B comparison', exact: true }).count(), 0,
    'Beginner mode should hide advanced mastering comparisons');
  assert.equal(await page.getByRole('slider', { name: 'Target loudness' }).count(), 0,
    'Beginner mode should keep custom mastering targets hidden');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('heading', { name: 'Settings', exact: true, level: 1 }).waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Interface', exact: true }).click();
  await page.getByRole('button', { name: /^Engineer\b/ }).click();
  await page.getByRole('button', { name: 'Mastering', exact: true }).click();
  await page.getByRole('heading', { name: 'Mastering', exact: true, level: 1 }).waitFor({ state: 'visible' });
  const restoredDynamicEqRatio = page.locator('[data-dsp-control="knob"][data-dsp-param="b0_ratio"]');
  assert.equal(await restoredDynamicEqRatio.count(), 1,
    'Engineer mode should restore advanced DSP controls');
  assert.equal(await restoredDynamicEqRatio.getAttribute('aria-valuenow'), dynamicEqRatioBeforeModeChange,
    'Switching interface modes must not change existing DSP parameter values');
  await page.getByRole('heading', { name: 'A/B comparison', exact: true }).waitFor({ state: 'visible' });
  await page.getByRole('slider', { name: 'Target loudness' }).waitFor({ state: 'visible' });
  await page.setViewportSize({ width: 390, height: 844 });
  await checkNoHorizontalOverflow(page, 390);
  await assertControlInsideViewport(page, dynamicEqThreshold, 'Dynamic EQ threshold knob', 390);
  await page.setViewportSize({ width: 1440, height: 1000 });

  assert.equal(await page.getByRole('button', { name: /Playback tools/ }).count(), 0, 'Mastering should hide the More tools action');
  assert.equal(await page.getByText(/^\d+ processors$/).count(), 0, 'Mastering should not show the processor-count header badge');
  const styleList = page.locator('[data-mastering-style-list]');
  assert.equal(await styleList.evaluate((element) => getComputedStyle(element).overflowY), 'auto', 'Mastering styles should scroll vertically');
  assert.notEqual(await styleList.evaluate((element) => getComputedStyle(element).maxHeight), 'none', 'Mastering styles should be height constrained');
  await page.getByRole('button', { name: 'Studio', exact: true }).click();
  await page.waitForURL('**/#studio');

  // Cloud backup is visible and clearly disabled unless Supabase and Sonora sign-in are configured.
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('heading', { name: 'Settings', exact: true, level: 1 }).waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Storage & privacy', exact: true }).click();
  const cloudSyncHeading = page.getByRole('heading', { name: 'Cloud project sync', exact: true });
  await cloudSyncHeading.waitFor({ state: 'visible' });
  assert.equal(await page.getByText('This is a private backup. Other users cannot view or download it.', { exact: true }).count(), 1,
    'Cloud backups must be described as private to the Sonora account');
  const cloudSetupOrSignIn = page.getByText(/Cloud storage is not configured for this deployment|Sign in to Sonora to enable cloud backup/);
  await cloudSetupOrSignIn.waitFor({ state: 'visible' });
  assert.equal(await page.getByText(/service.role.key|service.role secret/i).count(), 0,
    'Cloud project sync must never ask a user for a service-role key');
  await page.getByRole('button', { name: 'Studio', exact: true }).click();
  await page.waitForURL('**/#studio');

  await page.locator('header.sonora-toolbar-shell').hover();
  await page.waitForFunction(() => Number.parseFloat(getComputedStyle(document.querySelector('.sonora-toolbar-actions')).opacity) > 0.95, undefined, { timeout: 3_000 });
  const addAudioButton = page.getByRole('button', { name: 'Add audio', exact: true });
  await addAudioButton.waitFor({ state: 'visible' });
  const studioBrandBounds = await page.locator('[data-sonora-brand]').boundingBox();
  const addAudioBounds = await addAudioButton.boundingBox();
  const addTrackButton = page.getByRole('button', { name: 'Add audio or track', exact: true });
  const addTrackBounds = await addTrackButton.boundingBox();
  assert.ok(studioBrandBounds && addAudioBounds && addTrackBounds, 'Studio brand and toolbar controls should have measurable bounds');
  assert.ok(Math.abs(addAudioBounds.height - addTrackBounds.height) <= 4,
    `Add audio height ${addAudioBounds.height}px should align with Add audio or track height ${addTrackBounds.height}px`);
  const workspaceBar = page.locator('[data-tour="studio-workspace-bar"]');
  const workspaceBarBounds = await workspaceBar.boundingBox();
  const workspaceTabs = page.locator('[data-tour="studio-workspace-tabs"]');
  const workspaceTabsBounds = await workspaceTabs.boundingBox();
  const workspaceBarCenter = workspaceBarBounds ? workspaceBarBounds.x + workspaceBarBounds.width / 2 : Number.NaN;
  const controlsGroupCenter = addTrackBounds && workspaceTabsBounds
    ? (addTrackBounds.x + workspaceTabsBounds.x + workspaceTabsBounds.width) / 2
    : Number.NaN;
  assert.ok(Number.isFinite(controlsGroupCenter) && Number.isFinite(workspaceBarCenter) && Math.abs(controlsGroupCenter - workspaceBarCenter) <= 3,
    `Add audio or track and the workspace tabs should be centered; group center=${controlsGroupCenter}px, bar center=${workspaceBarCenter}px`);
  assert.equal(await page.getByRole('button', { name: /Manage tracks and buses/ }).count(), 0, 'Studio should not show the Manage tracks and buses shortcut');
  const studioSettingsButton = page.getByRole('button', { name: 'Settings', exact: true });
  assert.equal(await studioSettingsButton.count(), 1, 'Studio should expose exactly one Settings action');
  assert.equal(await page.getByRole('button', { name: 'Undo', exact: true }).count(), 0, 'Studio toolbar should not show a global Undo button');
  assert.equal(await page.getByRole('button', { name: 'Redo', exact: true }).count(), 0, 'Studio toolbar should not show a global Redo button');

  // Settings must be reachable from Studio, and app-level navigation must preserve the requested global opacity fade.
  const studioSearchClass = await page.getByRole('button', { name: 'Search Sonora', exact: true }).getAttribute('class');
  const studioExit = page.locator('main > .sonora-transition-exit');
  const navigateToSettings = studioSettingsButton.click();
  await Promise.all([navigateToSettings, studioExit.waitFor({ state: 'visible' })]);
  const studioExitDuration = await studioExit.evaluate((element) => getComputedStyle(element).animationDuration);
  const studioExitSeconds = Number.parseFloat(studioExitDuration) * (studioExitDuration.endsWith('ms') ? 0.001 : 1);
  assert.ok(Math.abs(studioExitSeconds - 1.3) < 0.002, `Studio page exit should use a 1300ms fade; got ${studioExitDuration}`);
  await page.getByRole('heading', { name: 'Settings', exact: true, level: 1 }).waitFor({ state: 'visible' });
  const settingsEnter = page.locator('main > .sonora-transition-enter');
  const settingsEnterDuration = await settingsEnter.evaluate((element) => getComputedStyle(element).animationDuration);
  const settingsEnterSeconds = Number.parseFloat(settingsEnterDuration) * (settingsEnterDuration.endsWith('ms') ? 0.001 : 1);
  assert.ok(Math.abs(settingsEnterSeconds - 2.1) < 0.002, `Settings page entry should use a 2100ms fade; got ${settingsEnterDuration}`);
  const settingsSearchClass = await page.getByRole('button', { name: 'Search Sonora', exact: true }).getAttribute('class');
  assert.equal(settingsSearchClass, studioSearchClass, 'Search must use the exact same shared visual control on Studio and global pages');
  assert.equal(await page.getByRole('button', { name: 'Undo', exact: true }).count(), 0, 'Global toolbar should not show Undo on Settings');
  assert.equal(await page.getByRole('button', { name: 'Redo', exact: true }).count(), 0, 'Global toolbar should not show Redo on Settings');
  await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('button', { name: 'Studio', exact: true }).click();
  await page.waitForURL('**/#studio');
  await page.getByRole('button', { name: 'Add audio', exact: true }).waitFor({ state: 'visible' });
  assert.equal(await page.getByText(/^Tracks\s+\d+$/).count(), 0, 'Studio should not repeat a Tracks count in the toolbar');

  // A new Studio session should prioritize the arrangement, while keeping the assistant one click away.
  const assistantToggle = page.getByRole('button', { name: 'AI Assistant', exact: true });
  await assistantToggle.waitFor({ state: 'visible' });
  assert.equal(await assistantToggle.getAttribute('aria-pressed'), 'false',
    'The AI Assistant should start collapsed in a new Studio session');
  const assistantIntro = page.locator('[data-tour="studio-assistant"]').getByRole('heading', { name: 'What would you like to improve?', exact: true });
  assert.equal(await assistantIntro.count(), 0, 'The assistant panel should not cover the initial workspace');
  await assistantToggle.click();
  await assistantIntro.waitFor({ state: 'visible' });
  assert.equal(await assistantToggle.getAttribute('aria-pressed'), 'true',
    'The AI Assistant should open when explicitly requested');

  const floatingAssistantTitle = page.locator('[data-assistant-drag-handle] .whitespace-nowrap').first();
  await floatingAssistantTitle.waitFor({ state: 'visible' });
  assert.equal(await floatingAssistantTitle.textContent(), 'Sonora AI',
    'The compact floating assistant should retain its full product name');
  const assistantHeader = page.locator('[data-assistant-drag-handle]');
  const assistantTitleBounds = await floatingAssistantTitle.boundingBox();
  const assistantCloseButton = assistantHeader.getByRole('button', { name: 'Close assistant' });
  const assistantCloseBounds = await assistantCloseButton.boundingBox();
  assert.ok(assistantTitleBounds && assistantCloseBounds &&
    Math.abs((assistantTitleBounds.y + assistantTitleBounds.height / 2) - (assistantCloseBounds.y + assistantCloseBounds.height / 2)) <= 3,
    'Sonora AI title and Close button should share the same header row');
  assert.equal(
    await floatingAssistantTitle.evaluate((element) => element.scrollWidth > element.clientWidth),
    false,
    'The floating assistant title should not be visually clipped',
  );
  await page.screenshot({ path: `${artifactDir}/studio-assistant-header.png`, fullPage: true });

  await assistantToggle.click();
  await assistantIntro.waitFor({ state: 'detached' });
  const studioTimeline = page.locator('.studio-session-timeline');
  const studioTimelineText = await studioTimeline.innerText();
  assert.equal(studioTimelineText.includes('Session timeline'), false, 'Studio should not show the Session timeline label');
  assert.equal(studioTimelineText.includes('00:00'), false, 'Studio should not show timeline ruler numbers');
  assert.equal(await page.getByRole('button', { name: 'Toggle loop' }).innerText(), '', 'The Studio Loop control should be icon-only');
  // Arrangement help must render above the timeline visuals, not behind them.
  const arrangementHelp = page.locator('.studio-fixed-frame').getByRole('button', { name: 'Explain this' }).first();
  await arrangementHelp.click();
  const arrangementHelpDialog = page.getByRole('dialog', { name: 'Edit your arrangement' });
  await arrangementHelpDialog.waitFor({ state: 'visible' });
  const arrangementHelpLayer = await arrangementHelpDialog.evaluate((element) => ({
    zIndex: Number.parseInt(getComputedStyle(element).zIndex, 10),
    bounds: element.getBoundingClientRect().toJSON(),
  }));
  assert.ok(arrangementHelpLayer.zIndex >= 140, 'Arrangement HelpTip should be layered above timeline visuals');
  assert.ok(arrangementHelpLayer.bounds.width > 0 && arrangementHelpLayer.bounds.height > 0,
    'Arrangement HelpTip should have a readable visible surface');
  await page.keyboard.press('Escape');
  await arrangementHelpDialog.waitFor({ state: 'detached' });

  await page.locator('header.sonora-toolbar-shell').hover();
  await page.waitForFunction(() => {
    const element = document.querySelector('header.sonora-toolbar-shell .sonora-toolbar-actions');
    return Boolean(element && Number.parseFloat(getComputedStyle(element).opacity) > 0.95);
  }, undefined, { timeout: 3_000 });
  await page.getByRole('button', { name: 'Start guided tour', exact: true }).click();
  const studioTour = page.locator('[role="dialog"][aria-labelledby="sonora-tour-title"]');
  await studioTour.getByRole('heading', { name: 'Manage your tracks', exact: true }).waitFor({ state: 'visible' });
  await studioTour.getByRole('button', { name: 'Next', exact: true }).click();
  await page.locator('.sonora-tour-step-exit').waitFor({ state: 'attached' });
  await studioTour.getByRole('heading', { name: 'Control playback', exact: true }).waitFor({ state: 'visible', timeout: 7000 });
  await page.keyboard.press('Escape');
  await studioTour.waitFor({ state: 'detached' });

  assert.equal(await assistantToggle.getAttribute('aria-pressed'), 'false',
    'The AI Assistant should close again on request');
  await page.screenshot({ path: `${artifactDir}/studio-empty-project.png`, fullPage: true });

  // The transport popover must move focus inside on open and restore it on Escape.
  const transportTools = page.getByRole('button', { name: /Playback tools/ });
  await transportTools.click();
  const transportDialog = page.getByRole('dialog', { name: 'Playback tools' });
  await transportDialog.waitFor({ state: 'visible' });
  assert.equal(
    await transportDialog.evaluate((element) => element.contains(document.activeElement)),
    true,
    'Opening playback tools should move focus inside the popover',
  );
  await page.keyboard.press('Escape');
  await transportDialog.waitFor({ state: 'detached' });
  await page.waitForFunction(
    () => document.activeElement?.getAttribute('aria-controls') === 'transport-more-tools',
    undefined,
    { timeout: 3_000 },
  );
  assert.equal(
    await transportTools.evaluate((element) => element === document.activeElement),
    true,
    'Escape should return focus to the playback-tools trigger',
  );

  // Create a harmless, empty audio track and verify the new centered add-track workflow.
  await page.locator('header.sonora-toolbar-shell').hover();
  await page.waitForFunction(() => {
    const element = document.querySelector('header.sonora-toolbar-shell .sonora-toolbar-actions');
    return Boolean(element && Number.parseFloat(getComputedStyle(element).opacity) > 0.95);
  }, undefined, { timeout: 3_000 });
  await page.getByRole('button', { name: 'Add audio', exact: true }).click();
  const addDialog = page.getByRole('dialog', { name: 'Add to session' });
  await addDialog.waitFor({ state: 'visible' });
  await addDialog.getByRole('button', { name: '＋ Track' }).click();
  await page.getByRole('button', { name: /^(Solo|Unsolo) Audio 1$/ }).waitFor({ state: 'visible' });
  const soloTrack = page.getByRole('button', { name: /^(Solo|Unsolo) Audio 1$/ });
  const muteTrack = page.getByRole('button', { name: /^(Mute|Unmute) Audio 1$/ });
  for (const control of [soloTrack, muteTrack]) {
    const bounds = await control.boundingBox();
    assert.ok(bounds && bounds.width >= 32 && bounds.height >= 32,
      `Track control hit area is ${bounds?.width ?? 0}×${bounds?.height ?? 0}px; expected at least 32×32px`);
    assert.equal(await control.getAttribute('aria-pressed'), 'false');
    await control.click();
    assert.equal(await control.getAttribute('aria-pressed'), 'true', 'Track control should expose its active state');
    await control.click();
    assert.equal(await control.getAttribute('aria-pressed'), 'false', 'Track control should return to its inactive state');
  }

  assert.equal(await page.getByRole('button', { name: /Manage tracks and buses/ }).count(), 0, 'Studio should not expose track-management shortcuts');
  assert.equal(await page.getByRole('button', { name: /Track settings/ }).count(), 0, 'Studio should not expose the old track-settings flyout');
  // Advanced track management remains available inside the Add audio or track dialog.
  await page.getByRole('button', { name: 'Add audio or track', exact: true }).click();
  const addTrackDialog = page.getByRole('dialog', { name: 'Add to session' });
  await addTrackDialog.waitFor({ state: 'visible' });
  await addTrackDialog.getByRole('heading', { name: 'AI stem separation', exact: true }).waitFor({ state: 'visible' });
  await addTrackDialog.getByText(/Import a main mix first/).waitFor({ state: 'visible' });
  await addTrackDialog.getByText(/No external account or API key is needed/).waitFor({ state: 'visible' });
  assert.equal(await addTrackDialog.getByLabel('Your Disband API key').count(), 0,
    'Users must not be asked for a third-party provider API key');
  const serverManagedStemService = await page.request.post(`${baseUrl}/api/stems/separations`, {
    data: Buffer.from('not-an-audio-file'),
    headers: { 'X-Sonora-Filename': 'smoke.wav' },
  });
  assert.equal(serverManagedStemService.status(), 503,
    'Stem separation must fail closed when the Sonora-owned provider secret is not configured in CI');
  await addTrackDialog.getByRole('button', { name: 'Edit existing tracks', exact: true }).click();
  const sessionTracksDialog = page.getByRole('dialog', { name: 'Session tracks' });
  await sessionTracksDialog.waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Close' }).last().click();
  await sessionTracksDialog.waitFor({ state: 'detached' });
  await page.screenshot({ path: `${artifactDir}/studio-toolbar-controls.png`, fullPage: true });
  await assistantToggle.click();
  await assistantIntro.waitFor({ state: 'visible' });
  const assistantScope = assistantHeader.getByRole('button', { name: 'Full mix', exact: true });
  const assistantOffline = assistantHeader.getByText('Offline mode', { exact: true });
  const assistantHelp = assistantHeader.getByRole('button', { name: 'Explain this' });
  for (const [label, control] of [['Full mix', assistantScope], ['Offline mode', assistantOffline], ['help', assistantHelp]]) {
    await control.waitFor({ state: 'visible' });
    const bounds = await control.boundingBox();
    assert.ok(bounds && bounds.height > 0, `Sonora AI ${label} control should be visible`);
  }
  const scopeBounds = await assistantScope.boundingBox();
  const offlineBounds = await assistantOffline.boundingBox();
  const assistantHelpBounds = await assistantHelp.boundingBox();
  assert.ok(scopeBounds && offlineBounds && assistantHelpBounds &&
    Math.abs((scopeBounds.y + scopeBounds.height / 2) - (offlineBounds.y + offlineBounds.height / 2)) <= 8 &&
    Math.abs((scopeBounds.y + scopeBounds.height / 2) - (assistantHelpBounds.y + assistantHelpBounds.height / 2)) <= 8,
    'Full mix, Offline mode and the help button should align on the same Sonora AI control row');
  await assistantToggle.click();
  await assistantIntro.waitFor({ state: 'detached' });
  // Reference Match uses the shared HelpTip control. Verify the larger target
  // and the non-modal dialog's keyboard focus lifecycle on a real product page.
  await page.goto(`${baseUrl}#reference`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'Reference Match', exact: true, level: 1 }).waitFor({ state: 'visible' });
  assert.equal(await page.getByText('Limits of reference matching', { exact: true }).count(), 0, 'Reference Match should not show the Limits panel');
  const uploadReference = page.getByRole('button', { name: 'Upload reference', exact: true }).first();
  const uploadReferenceFontSize = await uploadReference.evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize));
  assert.ok(uploadReferenceFontSize <= 13, `Upload reference font size ${uploadReferenceFontSize}px should match compact action typography`);
  const referenceActions = [
    uploadReference,
    page.getByRole('button', { name: 'Analyse all', exact: true }),
    page.getByRole('button', { name: 'Generate chain', exact: true }),
  ];
  const referenceActionMetrics = await Promise.all(referenceActions.map((action) => action.evaluate((element) => ({
    fontSize: getComputedStyle(element).fontSize,
    height: Math.round(element.getBoundingClientRect().height),
  }))));
  assert.equal(new Set(referenceActionMetrics.map((item) => item.fontSize)).size, 1, 'Reference Match primary actions should use one shared font size');
  assert.equal(new Set(referenceActionMetrics.map((item) => item.height)).size, 1, 'Reference Match primary actions should use one shared height');
  const referenceBrandBounds = await page.locator('[data-sonora-brand]').boundingBox();
  assert.ok(referenceBrandBounds, 'Reference navigation should render the Sonora brand marker');
  assert.ok(Math.abs(referenceBrandBounds.x - studioBrandBounds.x) <= 1,
    `Sonora logo should remain fixed: Studio x=${studioBrandBounds.x}px, Reference x=${referenceBrandBounds.x}px`);
  const referenceHeader = page.locator('main header').filter({
    has: page.getByRole('heading', { name: 'Reference Match', exact: true, level: 1 }),
  });
  const helpTrigger = referenceHeader.getByRole('button', { name: 'Explain this' });
  await helpTrigger.waitFor({ state: 'visible' });
  await page.screenshot({ path: `${artifactDir}/reference-match.png`, fullPage: true });
  const helpBounds = await helpTrigger.boundingBox();
  assert.ok(helpBounds && helpBounds.width >= 36 && helpBounds.height >= 36,
    `Help trigger is ${helpBounds?.width ?? 0}×${helpBounds?.height ?? 0}px; expected at least 36×36px on desktop`);
  const helpControlId = await helpTrigger.getAttribute('aria-controls');
  await helpTrigger.click();
  const helpDialog = page.getByRole('dialog', { name: 'What is reference matching?' });
  await helpDialog.waitFor({ state: 'visible' });
  await page.screenshot({ path: `${artifactDir}/reference-help.png`, fullPage: true });
  await page.waitForFunction(
    () => {
      const dialog = document.querySelector('[role="dialog"][aria-label="What is reference matching?"]');
      return Boolean(dialog && dialog.contains(document.activeElement));
    },
    undefined,
    { timeout: 3_000 },
  );
  assert.equal(await helpDialog.evaluate((element) => element.contains(document.activeElement)), true,
    'Opening a HelpTip should move focus into its explanation');
  await page.keyboard.press('Escape');
  await helpDialog.waitFor({ state: 'detached' });
  await page.waitForFunction(
    (controlId) => document.activeElement?.getAttribute('aria-controls') === controlId,
    helpControlId,
    { timeout: 3_000 },
  );
  assert.equal(await helpTrigger.evaluate((element) => element === document.activeElement), true,
    'Escape should return focus to the HelpTip trigger');

  // Capture the remaining core product screens at a consistent desktop width.
  // These checks catch route-level rendering errors and horizontal overflow.
  const screenAudit = [
    { route: 'mastering', heading: 'Mastering', artifact: 'mastering-desktop.png' },
    { route: 'analysis', heading: 'Audio analysis', artifact: 'analysis-desktop.png' },
    { route: 'export', heading: 'Export', artifact: 'export-desktop.png' },
    { route: 'settings', heading: 'Settings', artifact: 'settings-desktop.png' },
    { route: 'projects', heading: 'Projects', artifact: 'projects-desktop.png' },
  ];
  for (const item of screenAudit) {
    await page.goto(`${baseUrl}#${item.route}`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: item.heading, exact: true, level: 1 }).waitFor({ state: 'visible' });
    assert.equal(await page.getByRole('button', { name: 'Search Sonora', exact: true }).count(), 1, 'Search Sonora should be available on every workspace page');
    assert.equal(await page.getByRole('button', { name: 'Undo', exact: true }).count(), 0, 'Global toolbar should not display Undo on any workspace page');
    assert.equal(await page.getByRole('button', { name: 'Redo', exact: true }).count(), 0, 'Global toolbar should not display Redo on any workspace page');
    assert.equal(await page.getByRole('button', { name: 'Settings', exact: true }).count(), 1, 'Settings should be available on every workspace page');
    assert.equal(await page.getByRole('button', { name: 'More', exact: true }).count(), 0, 'The toolbar should not display a More button');
    await checkNoHorizontalOverflow(page, 1440);
    await page.screenshot({ path: `${artifactDir}/${item.artifact}`, fullPage: true });
    if (item.route === 'settings') {
      await page.getByRole('button', { name: 'Interface', exact: true }).click();
      const settingsExit = page.locator('[data-tour="settings-content"] .sonora-transition-exit');
      await settingsExit.waitFor({ state: 'visible' });
      const settingsExitDuration = await settingsExit.evaluate((element) => getComputedStyle(element).animationDuration);
      const settingsExitSeconds = Number.parseFloat(settingsExitDuration) * (settingsExitDuration.endsWith('ms') ? 0.001 : 1);
      assert.ok(Math.abs(settingsExitSeconds - 0.22) < 0.002, `Settings section exit should use a 220ms fade; got ${settingsExitDuration}`);
      const settingsEnter = page.locator('[data-tour="settings-content"] .sonora-transition-enter');
      await settingsEnter.waitFor({ state: 'visible' });
      const settingsEnterDuration = await settingsEnter.evaluate((element) => getComputedStyle(element).animationDuration);
      const settingsEnterSeconds = Number.parseFloat(settingsEnterDuration) * (settingsEnterDuration.endsWith('ms') ? 0.001 : 1);
      assert.ok(Math.abs(settingsEnterSeconds - 0.28) < 0.002, `Settings section entry should use a 280ms fade; got ${settingsEnterDuration}`);
      await page.getByRole('button', { name: 'AI assistant', exact: true }).click();
      const settingsReturnExit = page.locator('[data-tour="settings-content"] .sonora-transition-exit');
      await settingsReturnExit.waitFor({ state: 'visible' });
      const settingsReturnDuration = await settingsReturnExit.evaluate((element) => getComputedStyle(element).animationDuration);
      const settingsReturnSeconds = Number.parseFloat(settingsReturnDuration) * (settingsReturnDuration.endsWith('ms') ? 0.001 : 1);
      assert.ok(Math.abs(settingsReturnSeconds - 0.22) < 0.002, `Settings return transition should use a 220ms fade; got ${settingsReturnDuration}`);
    }
  }

  // Pricing sections should cross-fade without inheriting the slow full-page transition.
  await page.goto(`${baseUrl}#plans`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'Make room for your next record.', exact: true, level: 1 }).waitFor({ state: 'visible' });
  const aiCreditsTab = page.getByRole('button', { name: 'AI credits', exact: true });
  const pricingExit = page.locator('.sonora-pricing-panels-transition.sonora-transition-exit');
  await Promise.all([aiCreditsTab.click(), pricingExit.waitFor({ state: 'visible' })]);
  const pricingExitDuration = await pricingExit.evaluate((element) => getComputedStyle(element).animationDuration);
  const pricingExitSeconds = Number.parseFloat(pricingExitDuration) * (pricingExitDuration.endsWith('ms') ? 0.001 : 1);
  assert.ok(Math.abs(pricingExitSeconds - 0.18) < 0.002, `Pricing panel exit should use a 180ms fade; got ${pricingExitDuration}`);
  const pricingEnter = page.locator('.sonora-pricing-panels-transition.sonora-transition-enter');
  await pricingEnter.waitFor({ state: 'visible' });
  const pricingEnterDuration = await pricingEnter.evaluate((element) => getComputedStyle(element).animationDuration);
  const pricingEnterSeconds = Number.parseFloat(pricingEnterDuration) * (pricingEnterDuration.endsWith('ms') ? 0.001 : 1);
  assert.ok(Math.abs(pricingEnterSeconds - 0.26) < 0.002, `Pricing panel entry should use a 260ms fade; got ${pricingEnterDuration}`);
  await page.getByRole('heading', { name: 'Keep expensive AI work predictable.', exact: true, level: 2 }).waitFor({ state: 'visible' });

  // The framed application should use more of a large display and follow dynamic viewport height.
  await page.goto(`${baseUrl}#dashboard`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'Your studio', exact: true }).waitFor({ state: 'visible' });
  await page.setViewportSize({ width: 1440, height: 1000 });
  const mediumWindow = await page.locator('[data-sonora-app-window]').boundingBox();
  await page.setViewportSize({ width: 1920, height: 1080 });
  const largeWindow = await page.locator('[data-sonora-app-window]').boundingBox();
  assert.ok(mediumWindow && largeWindow && largeWindow.width > mediumWindow.width + 400,
    `Sonora application window should expand with a wider display; medium=${mediumWindow?.width}px, large=${largeWindow?.width}px`);
  assert.ok(largeWindow && largeWindow.height > (mediumWindow?.height ?? 0) + 60,
    `Sonora application window should adapt to a taller viewport; medium=${mediumWindow?.height}px, large=${largeWindow?.height}px`);
  await checkNoHorizontalOverflow(page, 1920);
  await page.setViewportSize({ width: 1440, height: 1000 });

  // Review the core production workspaces at tablet and phone widths.
  // Keep the existing desktop screenshots above; this matrix checks the screens
  // that previously had desktop-only evidence and verifies their primary controls stay on-screen.
  // The preceding route checks may have left a project in IndexedDB.
  // Reopen it for the workspace audit; create one only when storage is empty.
  const existingProjectOpen = page.getByRole('button', { name: 'Open', exact: true }).first();
  if (await existingProjectOpen.isVisible()) {
    await existingProjectOpen.click();
  } else {
    await page.getByRole('button', { name: 'Create blank project', exact: true }).click();
  }
  await page.waitForURL('**/#studio');

  // Capture the actual opened-project state before entering the responsive matrix.
  const projectBootstrapDiagnostics = await page.evaluate(() => ({
    hash: window.location.hash,
    headings: Array.from(document.querySelectorAll('h1')).map((element) => ({
      text: element.textContent?.trim(),
      visible: element.getBoundingClientRect().width > 0 && element.getBoundingClientRect().height > 0,
    })),
    mainText: document.querySelector('main')?.innerText.slice(0, 1800) ?? '',
    statusText: document.querySelector('[role="status"]')?.textContent?.trim() ?? null,
    alertText: document.querySelector('[role="alert"]')?.textContent?.trim() ?? null,
  }));
  console.log('Responsive project bootstrap diagnostics:', JSON.stringify(projectBootstrapDiagnostics));
  await page.screenshot({ path: `${artifactDir}/responsive-project-bootstrap.png`, fullPage: true });

  // Studio identifies its active workspace through its primary action. The
  // branded H1 belongs to a hidden navigation variant and is not a reliable
  // readiness signal for this route.
  await page.getByRole('button', { name: 'Add audio', exact: true })
    .waitFor({ state: 'visible' });

  const responsiveWorkspaceAudit = [
    {
      route: 'studio',
      heading: null,
      controls: [{ role: 'button', name: 'Add audio' }],
      artifact: 'studio',
    },
    {
      route: 'reference',
      heading: 'Reference Match',
      // Reference Match also has an empty-state Upload reference CTA.
      // Test the always-visible header action explicitly.
      controls: [{ role: 'button', name: 'Upload reference', first: true }],
      artifact: 'reference-match',
    },
    {
      route: 'mastering',
      heading: 'Mastering',
      controls: [
        { role: 'button', name: 'Start mastering' },
        { role: 'button', name: 'Export' },
      ],
      artifact: 'mastering',
    },
    {
      route: 'export',
      heading: 'Export',
      controls: [{ role: 'combobox', name: 'Format' }],
      artifact: 'export',
    },
  ];

  for (const viewport of [
    { width: 1024, height: 900, suffix: 'tablet-1024' },
    { width: 768, height: 1024, suffix: 'tablet-768' },
    { width: 390, height: 844, suffix: 'mobile-390' },
    { width: 360, height: 800, suffix: 'mobile-360' },
  ]) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    for (const item of responsiveWorkspaceAudit) {
      // Navigate through the app hash instead of reloading the document.
      // A full reload clears the current in-memory project and correctly gates Studio routes.
      await page.evaluate((route) => { window.location.hash = route; }, item.route);
      const routeReady = item.heading
        ? page.getByRole('heading', { name: item.heading, exact: true, level: 1 })
        : page.getByRole(item.controls[0].role, { name: item.controls[0].name, exact: true });
      await routeReady.waitFor({ state: 'visible' });
      await page.evaluate(() => {
        window.scrollTo(0, 0);
        const main = document.querySelector('main');
        if (main) main.scrollTop = 0;
      });
      await checkNoHorizontalOverflow(page, viewport.width);

      for (const control of item.controls) {
        const matches = page.getByRole(control.role, { name: control.name, exact: true });
        const locator = control.first ? matches.first() : matches;
        await assertControlInsideViewport(
          page,
          locator,
          `${item.route} primary control "${control.name}"`,
          viewport.width,
        );
      }

      await page.screenshot({
        path: `${artifactDir}/${item.artifact}-${viewport.suffix}.png`,
        fullPage: true,
      });
    }
  }

  await page.setViewportSize({ width: 1440, height: 1000 });

  // Exercise pointer:coarse sizing at a tablet-width viewport. This catches
  // breakpoint-only sizing that accidentally shrinks controls on touch tablets.
  const touchPage = await browser.newPage({
    viewport: { width: 1024, height: 900 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  });
  assert.equal(
    await touchPage.evaluate(() => window.matchMedia('(pointer: coarse)').matches),
    true,
    'Touch test context should expose a coarse pointer',
  );
  await touchPage.goto(`${baseUrl}#dashboard`, { waitUntil: 'domcontentloaded' });
  await touchPage.getByRole('navigation', { name: 'Primary navigation' }).waitFor({ state: 'visible' });
  const touchMoreButton = touchPage.getByRole('button', { name: 'Workspace menu', exact: true });
  await touchMoreButton.waitFor({ state: 'visible' });
  await touchMoreButton.click();
  const touchMoreMenu = touchPage.getByRole('menu', { name: 'Workspace navigation' });
  await touchMoreMenu.getByRole('menuitem', { name: 'Projects', exact: true }).click();
  await touchPage.getByRole('heading', { name: 'Projects', exact: true, level: 1 }).waitFor({ state: 'visible' });
  const touchCreateDiagnostics = await touchPage.evaluate(() => {
    const element = document.querySelector('[data-tour="projects-create"]');
    const rect = element?.getBoundingClientRect();
    return {
      url: location.href,
      viewport: { width: document.documentElement.clientWidth, height: document.documentElement.clientHeight },
      bodyText: document.body.innerText.slice(0, 2_000),
      mainHtml: document.querySelector('main')?.outerHTML.slice(0, 8_000),
      createContainerCount: document.querySelectorAll('[data-tour="projects-create"]').length,
      container: rect ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height } : null,
      buttons: Array.from(element?.querySelectorAll('button') ?? []).map((button) => {
        const bounds = button.getBoundingClientRect();
        return { text: button.innerText, ariaLabel: button.getAttribute('aria-label'), disabled: button.disabled, visible: bounds.width > 0 && bounds.height > 0, rect: { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height }, outerHTML: button.outerHTML.slice(0, 500) };
      }),
      dialogs: Array.from(document.querySelectorAll('[role="dialog"], [aria-modal="true"]')).map((dialog) => ({ label: dialog.getAttribute('aria-label'), text: dialog.textContent?.slice(0, 120) })),
    };
  });
  console.log('Touch Projects create diagnostics:', JSON.stringify(touchCreateDiagnostics));
  await touchPage.screenshot({ path: `${artifactDir}/projects-touch-before-create.png`, fullPage: true });
  assert.equal(touchCreateDiagnostics.createContainerCount, 1,
    `Expected the Projects create container in the touch viewport. Diagnostics: ${JSON.stringify(touchCreateDiagnostics)}`);
  const touchCreateButton = touchPage.locator('[data-tour="projects-create"]').getByRole('button', { name: 'Create blank project' });
  await touchCreateButton.click();
  await touchPage.waitForURL('**/#studio');
  await touchPage.getByRole('button', { name: 'Add audio', exact: true }).click();
  const touchAddDialog = touchPage.getByRole('dialog', { name: 'Add to session' });
  await touchAddDialog.waitFor({ state: 'visible' });
  await touchAddDialog.getByRole('button', { name: '＋ Track' }).click();
  const touchAddTrackButton = touchPage.getByRole('button', { name: 'Add audio or track', exact: true });
  const touchAddTrackBounds = await touchAddTrackButton.boundingBox();
  assert.ok(touchAddTrackBounds && touchAddTrackBounds.width >= 44 && touchAddTrackBounds.height >= 44,
    `Touch add-track target is ${touchAddTrackBounds?.width ?? 0}×${touchAddTrackBounds?.height ?? 0}px; expected at least 44×44px`);
  assert.equal(await touchPage.getByRole('button', { name: /Manage tracks and buses/ }).count(), 0, 'Touch Studio should not show the old track-management shortcut');
  const touchSettingsButton = touchPage.getByRole('button', { name: 'Settings', exact: true });
  assert.equal(await touchSettingsButton.count(), 1, 'Touch Studio should expose exactly one Settings action');
  const touchSettingsBounds = await touchSettingsButton.boundingBox();
  assert.ok(touchSettingsBounds && touchSettingsBounds.width >= 40 && touchSettingsBounds.height >= 40,
    `Touch Settings target is ${touchSettingsBounds?.width ?? 0}×${touchSettingsBounds?.height ?? 0}px; expected at least 40×40px`);
  await touchPage.screenshot({ path: `${artifactDir}/studio-touch-tablet.png`, fullPage: true });

  await touchPage.goto(`${baseUrl}#projects`, { waitUntil: 'domcontentloaded' });
  const projectSearch = touchPage.getByRole('searchbox', { name: 'Search projects' });
  await projectSearch.waitFor({ state: 'visible' });
  await projectSearch.fill('no-project-with-this-name');
  await touchPage.getByText('No matching projects', { exact: true }).waitFor({ state: 'visible' });
  const clearSearch = touchPage.getByRole('button', { name: 'Clear search', exact: true });
  await clearSearch.waitFor({ state: 'visible' });
  await clearSearch.click();
  assert.equal(await projectSearch.inputValue(), '', 'Clear search should reset the current query');
  await touchPage.locator('main').getByText('Untitled project', { exact: true }).waitFor({ state: 'visible' });
  await touchPage.close();

  // Verify manual locale persistence and CJK layout at the narrowest supported mobile width.
  // This checks the actual app shell and core workspaces, not just the locale catalogue.
  for (const locale of ['ja', 'zh-CN', 'ko']) {
    await page.evaluate(() => { window.location.hash = 'settings'; });
    const localeSelect = page.locator('main header select').first();
    await localeSelect.waitFor({ state: 'visible' });
    await localeSelect.selectOption(locale);
    await page.waitForFunction((expected) => document.documentElement.lang === expected, locale);
    const expectedLanguageLabels = { ja: '言語', 'zh-CN': '语言', ko: '언어' };
    const expectedHeadings = {
      dashboard: { ja: 'あなたのスタジオ', 'zh-CN': '你的工作室', ko: '내 스튜디오' },
      projects: { ja: 'プロジェクト', 'zh-CN': '项目', ko: '프로젝트' },
      settings: { ja: '設定', 'zh-CN': '设置', ko: '설정' },
    };
    assert.equal(await localeSelect.getAttribute('aria-label'), expectedLanguageLabels[locale],
      `Language selector should be accessible in ${locale}`);
    assert.equal(
      await page.evaluate(() => localStorage.getItem('sonora:language')),
      locale,
      `Manual locale selection should persist for ${locale}`,
    );
    await page.setViewportSize({ width: 360, height: 800 });
    for (const route of ['dashboard', 'projects', 'studio', 'settings']) {
      await page.evaluate((nextRoute) => { window.location.hash = nextRoute; }, route);
      await page.waitForTimeout(320);
      if (expectedHeadings[route]) {
        await page.getByRole('heading', { name: expectedHeadings[route][locale] }).waitFor({ state: 'visible' });
      }
      await checkNoHorizontalOverflow(page, 360);
    }
  }
  await page.setViewportSize({ width: 1440, height: 1000 });

  assert.deepEqual(pageErrors, [], `Browser page errors: ${pageErrors.join('; ')}`);
  assert.deepEqual(consoleErrors, [], `Browser console errors: ${consoleErrors.join('; ')}`);
  assert.deepEqual(failedRequests, [], `Failed browser requests: ${JSON.stringify(failedRequests)}`);

  console.log(`Sonora browser smoke checks passed in ${browserName}.`);
  console.log('Screenshots: landing desktop 1440, tablet 768, mobile 390; Projects onboarding desktop/tablet/mobile.');
} finally {
  if (browser) await browser.close();
  if (serverReady && server.exitCode === null) {
    server.kill('SIGTERM');
    await Promise.race([
      new Promise((resolve) => server.once('exit', resolve)),
      delay(5_000),
    ]);
    if (server.exitCode === null) server.kill('SIGKILL');
  } else if (server.exitCode === null) {
    server.kill('SIGTERM');
  }
}
