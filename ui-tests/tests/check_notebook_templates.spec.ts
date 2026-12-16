/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { expect, test } from '@jupyterlab/galata';
import { Locator, Page } from '@playwright/test';

const TEST_TIMEOUT = 5 * 60 * 1000;
const TABLE_HEADERS = ['Category', 'Name', 'Description'];

/**
 * Ensures the JupyterLab Launcher tab is active and Google Cloud Resources section is loaded.
 */
async function ensureLauncherVisible(page: Page): Promise<void> {
  const launcherBody = page.locator('.jp-Launcher-body:visible').first();
  if (!(await launcherBody.isVisible())) {
    const launcherTab = page
      .locator('.lm-TabBar-tab, .p-TabBar-tab', { hasText: 'Launcher' })
      .first();
    if (await launcherTab.isVisible()) {
      await launcherTab.click();
    } else {
      await page.getByRole('button', { name: 'New Launcher' }).first().click();
    }
  }
  await expect(launcherBody).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Google Cloud Resources' }).first()
  ).toBeVisible({ timeout: 30000 });
}

/**
 * Ensures the File Browser sidebar widget has been initialized before opening a template.
 */
async function ensureFileBrowserInitialized(page: Page): Promise<void> {
  const fileBrowserTab = page
    .getByRole('tab', { name: /File Browser/i })
    .first();
  if (await fileBrowserTab.isVisible()) {
    const wasSelected =
      (await fileBrowserTab.getAttribute('aria-selected')) === 'true';
    if (wasSelected) {
      await fileBrowserTab.click();
    }
    await fileBrowserTab.click();
    await expect(
      page.getByRole('region', { name: 'File Browser Section' })
    ).toBeVisible({ timeout: 10000 });
    if (!wasSelected) {
      await fileBrowserTab.click();
    }
  }
}

/**
 * Navigates to the Notebook Templates page from the Launcher and waits for loading to complete.
 */
async function navigateToNotebookTemplates(page: Page): Promise<void> {
  await ensureLauncherVisible(page);
  const templatesTabs = page.locator('.lm-TabBar-tab, .p-TabBar-tab', {
    hasText: 'Notebook Templates'
  });
  const previousTabCount = await templatesTabs.count();

  const card = page
    .locator(
      '[data-category="Google Cloud Resources"][title="Notebook Templates"]:visible'
    )
    .first();
  await expect(card).toBeVisible();
  await card.click();

  await expect(templatesTabs).toHaveCount(previousTabCount + 1);
  await page
    .locator('.spin-loader-main:visible', { hasText: 'Loading Templates' })
    .waitFor({ state: 'hidden' });
  await page
    .locator('.spin-loader-main:visible', {
      hasText: 'Loading Notebook Templates'
    })
    .waitFor({ state: 'hidden' });

  await expect(
    page
      .locator('table.clusters-list-table:visible, .no-data-style:visible')
      .first()
  ).toBeVisible({ timeout: 30000 });
}

/**
 * Dismisses the "Select Kernel" modal dialog if displayed when opening a notebook template.
 */
async function dismissSelectKernelDialog(page: Page): Promise<void> {
  const kernelDialog = page
    .locator('dialog[aria-modal="true"], .jp-Dialog')
    .first();
  const isDialogVisible = await kernelDialog
    .waitFor({ state: 'visible', timeout: 3000 })
    .then(() => true)
    .catch(() => false);
  if (!isDialogVisible) {
    return;
  }

  for (const label of ['Select Kernel', 'Select', 'No Kernel', 'Cancel']) {
    const button = kernelDialog.getByRole('button', {
      name: label,
      exact: true
    });
    if (await button.isVisible()) {
      await button.click();
      return;
    }
  }
}

/**
 * Closes a main-area tab by label and discards unsaved changes prompt if shown.
 */
async function closeMainAreaTab(page: Page, tabLabel: string): Promise<void> {
  const tab = page
    .locator('.lm-TabBar-tab, .p-TabBar-tab', { hasText: tabLabel })
    .first();
  if (await tab.isVisible()) {
    await tab
      .locator('.lm-TabBar-tabCloseIcon, .p-TabBar-tabCloseIcon')
      .click();
    const discardButton = page.getByRole('button', { name: 'Discard' });
    const hasDiscard = await discardButton
      .waitFor({ state: 'visible', timeout: 1500 })
      .then(() => true)
      .catch(() => false);
    if (hasDiscard) {
      await discardButton.click();
    }
  }
}

/**
 * Closes all main-area tabs matching the provided label.
 */
async function closeAllMainAreaTabs(
  page: Page,
  tabLabel: string
): Promise<void> {
  const tabs = page.locator('.lm-TabBar-tab, .p-TabBar-tab', {
    hasText: tabLabel
  });
  for (let i = 0; i < 10 && (await tabs.count()) > 0; i++) {
    await closeMainAreaTab(page, tabLabel);
  }
}

/**
 * Changes the Rows per page dropdown selection in the pagination bar.
 */
async function selectRowsPerPage(
  page: Page,
  paginationView: Locator,
  pageSize: 50 | 100 | 200
): Promise<void> {
  const dropdown = paginationView
    .locator('.MuiSelect-select, [role="combobox"]')
    .first();
  await dropdown.click();
  await page
    .getByRole('option', { name: String(pageSize), exact: true })
    .click();
}

/**
 * Switches JupyterLab UI theme via Settings -> Theme menu.
 */
async function switchTheme(
  page: Page,
  themeName: 'JupyterLab Dark' | 'JupyterLab Light'
): Promise<void> {
  await page
    .getByLabel('main menu', { exact: true })
    .getByText('Settings', { exact: true })
    .click();

  const settingsMenu = page.getByRole('menu').first();
  await expect(settingsMenu).toBeVisible();

  const themeMenu = settingsMenu.getByText('Theme', { exact: true }).first();
  await expect(themeMenu).toBeVisible();
  await themeMenu.hover();

  const themeOption = page
    .getByRole('menu')
    .getByText(themeName, { exact: true })
    .first();
  const isSubmenuOpen = await themeOption
    .waitFor({ state: 'visible', timeout: 2000 })
    .then(() => true)
    .catch(() => false);
  if (!isSubmenuOpen) {
    await themeMenu.click();
    await expect(themeOption).toBeVisible({ timeout: 5000 });
  }
  await themeOption.click();
  await expect(page.locator('body')).toHaveAttribute(
    'data-jp-theme-name',
    themeName,
    { timeout: 10000 }
  );
}

/**
 * Returns the visible Notebook Templates table rows locator.
 */
function getTemplateRows(page: Page): Locator {
  return page.locator(
    'table.clusters-list-table:visible tbody.clusters-table-body tr'
  );
}

test.describe('Notebook Template tests', () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(TEST_TIMEOUT);
    await ensureLauncherVisible(page);
  });

  test('Sanity: Can verify Notebook Templates Launcher card and page structure', async ({
    page
  }) => {
    // Verify Notebook Templates card in Launcher under Google Cloud Resources
    const templatesCard = page.locator(
      '[data-category="Google Cloud Resources"][title="Notebook Templates"]'
    );
    await expect(templatesCard).toBeVisible();
    await expect(
      templatesCard.locator('.jp-LauncherCard-icon svg')
    ).toBeVisible();
    await expect(templatesCard.locator('.jp-LauncherCard-label')).toHaveText(
      'Notebook Templates'
    );

    // Navigate to Notebook Templates page
    await navigateToNotebookTemplates(page);

    const templatesTab = page
      .locator('.lm-TabBar-tab, .p-TabBar-tab', {
        hasText: 'Notebook Templates'
      })
      .first();
    await expect(templatesTab).toBeVisible();
    await expect(
      templatesTab.locator('.lm-TabBar-tabIcon svg, .p-TabBar-tabIcon svg')
    ).toBeVisible();

    const table = page.locator('table.clusters-list-table:visible');
    if (await table.isVisible()) {
      // Verify search filter input and filter icon
      await expect(
        page.locator('.filter-cluster-overlay:visible .filter-cluster-icon svg')
      ).toBeVisible();
      await expect(page.getByPlaceholder('Filter Table')).toBeVisible();

      // Verify table column headers
      for (const header of TABLE_HEADERS) {
        await expect(
          table.getByRole('columnheader', { name: header, exact: true })
        ).toBeVisible();
      }

      // Verify template rows are displayed
      const rows = getTemplateRows(page);
      expect(await rows.count()).toBeGreaterThan(0);
    } else {
      await expect(page.getByText('No rows to display')).toBeVisible();
    }

    await closeMainAreaTab(page, 'Notebook Templates');
  });

  test('Sanity: Can verify template rows display Category, Name, Description, and Use this template action', async ({
    page
  }) => {
    await navigateToNotebookTemplates(page);

    const table = page.locator('table.clusters-list-table:visible');
    if (await table.isVisible()) {
      const rows = getTemplateRows(page);
      const totalRows = await rows.count();
      expect(totalRows).toBeGreaterThan(0);

      // Spot-check up to the first 10 visible rows
      const rowsToCheck = Math.min(totalRows, 10);
      for (let i = 0; i < rowsToCheck; i++) {
        const cells = rows.nth(i).locator('td');
        await expect(cells).toHaveCount(4);

        const category = (await cells.nth(0).innerText()).trim();
        const name = (await cells.nth(1).innerText()).trim();
        expect(category.length).toBeGreaterThan(0);
        expect(name.length).toBeGreaterThan(0);

        const useTemplateBtn = cells
          .nth(3)
          .getByRole('button', { name: 'Use notebook template' });
        await expect(useTemplateBtn).toBeVisible();
        await expect(useTemplateBtn).toHaveText('Use this template');
        await expect(useTemplateBtn).toHaveAttribute(
          'title',
          'Use notebook template'
        );
      }
    } else {
      await expect(page.getByText('No rows to display')).toBeVisible();
    }

    await closeMainAreaTab(page, 'Notebook Templates');
  });

  test('Can filter notebook templates by Name (full and partial match)', async ({
    page
  }) => {
    await navigateToNotebookTemplates(page);

    const table = page.locator('table.clusters-list-table:visible');
    if (await table.isVisible()) {
      const rows = getTemplateRows(page);
      const initialCount = await rows.count();
      expect(initialCount).toBeGreaterThan(0);

      const templateName = (
        await rows.first().locator('td').nth(1).innerText()
      ).trim();
      const filterInput = page.getByPlaceholder('Filter Table');

      // Full name match
      await filterInput.fill(templateName);
      const fullMatchCount = await rows.count();
      expect(fullMatchCount).toBeGreaterThanOrEqual(1);
      expect(fullMatchCount).toBeLessThanOrEqual(initialCount);
      await expect(table.locator('tbody.clusters-table-body')).toContainText(
        templateName
      );

      // Partial substring match
      const partialName = templateName
        .slice(0, Math.max(3, Math.floor(templateName.length / 2)))
        .trim();
      await filterInput.fill(partialName);
      expect(await rows.count()).toBeGreaterThanOrEqual(fullMatchCount);
      await expect(table.locator('tbody.clusters-table-body')).toContainText(
        templateName
      );

      // Clear filter and verify all rows are restored
      await filterInput.fill('');
      await expect(rows).toHaveCount(initialCount);
    } else {
      await expect(page.getByText('No rows to display')).toBeVisible();
    }

    await closeMainAreaTab(page, 'Notebook Templates');
  });

  test('Can filter notebook templates by Category', async ({ page }) => {
    await navigateToNotebookTemplates(page);

    const table = page.locator('table.clusters-list-table:visible');
    if (await table.isVisible()) {
      const rows = getTemplateRows(page);
      const initialCount = await rows.count();
      expect(initialCount).toBeGreaterThan(0);

      const category = (
        await rows.first().locator('td').nth(0).innerText()
      ).trim();
      const filterInput = page.getByPlaceholder('Filter Table');

      await filterInput.fill(category);
      const filteredCount = await rows.count();
      expect(filteredCount).toBeGreaterThanOrEqual(1);
      expect(filteredCount).toBeLessThanOrEqual(initialCount);
      await expect(table.locator('tbody.clusters-table-body')).toContainText(
        category
      );

      // Clear filter and verify initial rows are restored
      await filterInput.fill('');
      await expect(rows).toHaveCount(initialCount);
    } else {
      await expect(page.getByText('No rows to display')).toBeVisible();
    }

    await closeMainAreaTab(page, 'Notebook Templates');
  });

  test('Can filter notebook templates by Description', async ({ page }) => {
    await navigateToNotebookTemplates(page);

    const table = page.locator('table.clusters-list-table:visible');
    if (await table.isVisible()) {
      const rows = getTemplateRows(page);
      const initialCount = await rows.count();
      expect(initialCount).toBeGreaterThan(0);

      // Find the first row with a non-empty description
      let descriptionSnippet = '';
      const scanLimit = Math.min(initialCount, 10);
      for (let i = 0; i < scanLimit; i++) {
        const desc = (
          await rows.nth(i).locator('td').nth(2).innerText()
        ).trim();
        if (desc.length >= 5) {
          descriptionSnippet = desc.slice(0, Math.min(desc.length, 20)).trim();
          break;
        }
      }

      if (descriptionSnippet) {
        const filterInput = page.getByPlaceholder('Filter Table');
        await filterInput.fill(descriptionSnippet);
        const filteredCount = await rows.count();
        expect(filteredCount).toBeGreaterThanOrEqual(1);
        expect(filteredCount).toBeLessThanOrEqual(initialCount);
        await expect(table.locator('tbody.clusters-table-body')).toContainText(
          descriptionSnippet
        );

        // Clear filter and verify rows are restored
        await filterInput.fill('');
        await expect(rows).toHaveCount(initialCount);
      }
    } else {
      await expect(page.getByText('No rows to display')).toBeVisible();
    }

    await closeMainAreaTab(page, 'Notebook Templates');
  });

  test('Can filter notebook templates case-insensitively', async ({ page }) => {
    await navigateToNotebookTemplates(page);

    const table = page.locator('table.clusters-list-table:visible');
    if (await table.isVisible()) {
      const rows = getTemplateRows(page);
      const initialCount = await rows.count();
      expect(initialCount).toBeGreaterThan(0);

      const templateName = (
        await rows.first().locator('td').nth(1).innerText()
      ).trim();
      const filterInput = page.getByPlaceholder('Filter Table');

      // Lowercase search
      await filterInput.fill(templateName.toLowerCase());
      const lowerCount = await rows.count();
      expect(lowerCount).toBeGreaterThanOrEqual(1);
      await expect(table.locator('tbody.clusters-table-body')).toContainText(
        templateName
      );

      // Uppercase search
      await filterInput.fill(templateName.toUpperCase());
      await expect(rows).toHaveCount(lowerCount);
      await expect(table.locator('tbody.clusters-table-body')).toContainText(
        templateName
      );

      // Clear filter
      await filterInput.fill('');
      await expect(rows).toHaveCount(initialCount);
    } else {
      await expect(page.getByText('No rows to display')).toBeVisible();
    }

    await closeMainAreaTab(page, 'Notebook Templates');
  });

  test('Can verify Filter Table with non-matching and special character search terms', async ({
    page
  }) => {
    await navigateToNotebookTemplates(page);

    const table = page.locator('table.clusters-list-table:visible');
    if (await table.isVisible()) {
      const rows = getTemplateRows(page);
      const initialCount = await rows.count();
      const filterInput = page.getByPlaceholder('Filter Table');

      // Non-matching search term displays empty table body while preserving headers and search bar
      await filterInput.fill('nonexistent_template_xyz_12345');
      await expect(rows).toHaveCount(0);
      await expect(table).toBeVisible();
      await expect(filterInput).toBeVisible();
      for (const header of TABLE_HEADERS) {
        await expect(
          table.getByRole('columnheader', { name: header, exact: true })
        ).toBeVisible();
      }

      // Special characters do not break filtering
      await filterInput.fill('[invalid](regex)+$*?');
      await expect(rows).toHaveCount(0);
      await expect(table).toBeVisible();

      // Clearing search via keyboard restores all rows
      await filterInput.click();
      await page.keyboard.press('Control+a');
      await page.keyboard.press('Backspace');
      await expect(filterInput).toHaveValue('');
      await expect(rows).toHaveCount(initialCount);
    } else {
      await expect(page.getByText('No rows to display')).toBeVisible();
    }

    await closeMainAreaTab(page, 'Notebook Templates');
  });

  test('Sanity: Can verify pagination controls and rows per page selection', async ({
    page
  }) => {
    await navigateToNotebookTemplates(page);

    const table = page.locator('table.clusters-list-table:visible');
    if (!(await table.isVisible())) {
      await expect(page.getByText('No rows to display')).toBeVisible();
      await closeMainAreaTab(page, 'Notebook Templates');
      return;
    }

    const rows = getTemplateRows(page);
    const paginationView = page.locator('.pagination-parent-view:visible');
    const isPaginationVisible = await paginationView.isVisible();

    if (isPaginationVisible) {
      await expect(paginationView.getByText('Rows per page:')).toBeVisible();

      // Verify default page size of 50 and row count
      await expect(paginationView.locator('input')).toHaveValue('50');
      expect(await rows.count()).toBeLessThanOrEqual(50);

      const prevBtn = paginationView.locator('.page-move-button').first();
      const nextBtn = paginationView.locator('.page-move-button').nth(1);
      const pageRange = paginationView.locator('.page-display-part');

      // On first page, Previous button is disabled and Next is enabled
      await expect(prevBtn).toHaveClass(/disabled/);
      await expect(nextBtn).not.toHaveClass(/disabled/);
      await expect(pageRange).toContainText('1 - 50 of ');

      // Clicking disabled Previous stays on page 1
      await prevBtn.click();
      await expect(pageRange).toContainText('1 - 50 of ');

      // Navigate to page 2 and back to page 1
      await nextBtn.click();
      await expect(pageRange).toContainText('51 - ');
      expect(await rows.count()).toBeLessThanOrEqual(50);
      await expect(prevBtn).not.toHaveClass(/disabled/);

      await prevBtn.click();
      await expect(pageRange).toContainText('1 - 50 of ');
      await expect(prevBtn).toHaveClass(/disabled/);

      // Verify dropdown displays 50, 100, and 200 options
      const dropdown = paginationView
        .locator('.MuiSelect-select, [role="combobox"]')
        .first();
      await dropdown.click();
      await expect(
        page.getByRole('option', { name: '50', exact: true })
      ).toBeVisible();
      await expect(
        page.getByRole('option', { name: '100', exact: true })
      ).toBeVisible();
      await expect(
        page.getByRole('option', { name: '200', exact: true })
      ).toBeVisible();

      // Switch rows per page to 100
      await page.getByRole('option', { name: '100', exact: true }).click();
      await expect(paginationView.locator('input')).toHaveValue('100');
      expect(await rows.count()).toBeLessThanOrEqual(100);

      // Switch rows per page to 200
      await selectRowsPerPage(page, paginationView, 200);
      await expect(paginationView.locator('input')).toHaveValue('200');
      expect(await rows.count()).toBeLessThanOrEqual(200);

      // Switch rows per page back to 50
      await selectRowsPerPage(page, paginationView, 50);
      await expect(paginationView.locator('input')).toHaveValue('50');
      expect(await rows.count()).toBeLessThanOrEqual(50);
    } else {
      expect(await rows.count()).toBeLessThanOrEqual(50);
    }

    await closeMainAreaTab(page, 'Notebook Templates');
  });

  test('Can open a notebook template and verify notebook editor view', async ({
    page
  }) => {
    await ensureFileBrowserInitialized(page);
    await navigateToNotebookTemplates(page);

    const table = page.locator('table.clusters-list-table:visible');
    if (!(await table.isVisible())) {
      await expect(page.getByText('No rows to display')).toBeVisible();
      await closeMainAreaTab(page, 'Notebook Templates');
      return;
    }

    let openedTabTitle = '';
    try {
      // Open the first notebook template
      await getTemplateRows(page)
        .first()
        .getByRole('button', { name: 'Use notebook template' })
        .click();

      // Wait for the downloaded notebook to open in the main area
      const notebookPanel = page.locator('.jp-NotebookPanel:visible').first();
      await expect(notebookPanel).toBeVisible({ timeout: 30000 });

      await dismissSelectKernelDialog(page);

      const activeNotebookTab = page
        .locator('.lm-TabBar-tab.lm-mod-current, .p-TabBar-tab.p-mod-current')
        .filter({ hasText: '.ipynb' })
        .first();
      await expect(activeNotebookTab).toBeVisible();
      openedTabTitle = (
        await activeNotebookTab
          .locator('.lm-TabBar-tabLabel, .p-TabBar-tabLabel')
          .innerText()
      ).trim();

      // Verify notebook content and toolbar are rendered
      await expect(
        notebookPanel.locator('.jp-NotebookPanel-toolbar').first()
      ).toBeVisible();
      const cells = notebookPanel.locator('.jp-Cell');
      expect(await cells.count()).toBeGreaterThan(0);

      // Ensure the first cell is selected without clicking links inside markdown cells
      const duplicateCellBtn = page.getByRole('button', {
        name: 'Create a duplicate of this cell below'
      });
      if (!(await duplicateCellBtn.isVisible())) {
        await cells
          .first()
          .locator('.jp-InputPrompt, .jp-Collapser')
          .first()
          .click();
      }
      await expect(duplicateCellBtn).toBeVisible();
      await expect(
        page.getByRole('button', { name: /Move this cell up/i })
      ).toBeVisible();
      await expect(
        page.getByRole('button', { name: /Move this cell down/i })
      ).toBeVisible();
      await expect(
        page.getByRole('button', { name: 'Insert a cell above (A)' })
      ).toBeVisible();
      await expect(
        page
          .getByLabel('Cells', { exact: true })
          .getByRole('button', { name: 'Insert a cell below (B)' })
      ).toBeVisible();
      await expect(
        page.getByRole('button', { name: 'Delete this cell (D, D)' })
      ).toBeVisible();
    } finally {
      if (openedTabTitle) {
        await closeMainAreaTab(page, openedTabTitle);
      }
      await closeAllMainAreaTabs(page, 'Notebook Templates');
    }
  });

  test('Can filter for a specific template, open it, and switch back to the templates list', async ({
    page
  }) => {
    await ensureFileBrowserInitialized(page);
    await navigateToNotebookTemplates(page);

    const table = page.locator('table.clusters-list-table:visible');
    if (!(await table.isVisible())) {
      await expect(page.getByText('No rows to display')).toBeVisible();
      await closeMainAreaTab(page, 'Notebook Templates');
      return;
    }

    let openedTabTitle = '';
    try {
      const rows = getTemplateRows(page);
      const rowCount = await rows.count();
      expect(rowCount).toBeGreaterThan(0);

      // Pick the second template when available so we verify selecting a non-first row after filtering
      const targetRow = rowCount > 1 ? rows.nth(1) : rows.first();
      const targetName = (
        await targetRow.locator('td').nth(1).innerText()
      ).trim();

      const filterInput = page.getByPlaceholder('Filter Table');
      await filterInput.fill(targetName);
      expect(await rows.count()).toBeGreaterThanOrEqual(1);

      // Open the matching template
      const matchedRow = rows.filter({ hasText: targetName }).first();
      await matchedRow
        .getByRole('button', { name: 'Use notebook template' })
        .click();

      const notebookPanel = page.locator('.jp-NotebookPanel:visible').first();
      await expect(notebookPanel).toBeVisible({ timeout: 30000 });
      await dismissSelectKernelDialog(page);

      const activeNotebookTab = page
        .locator('.lm-TabBar-tab.lm-mod-current, .p-TabBar-tab.p-mod-current')
        .filter({ hasText: '.ipynb' })
        .first();
      await expect(activeNotebookTab).toBeVisible();
      openedTabTitle = (
        await activeNotebookTab
          .locator('.lm-TabBar-tabLabel, .p-TabBar-tabLabel')
          .innerText()
      ).trim();
      expect(await notebookPanel.locator('.jp-Cell').count()).toBeGreaterThan(
        0
      );

      // Switch back to Notebook Templates tab and verify the filter state is retained
      await page
        .locator('.lm-TabBar-tab, .p-TabBar-tab', {
          hasText: 'Notebook Templates'
        })
        .first()
        .click();
      await expect(filterInput).toHaveValue(targetName);
      await expect(table).toBeVisible();
    } finally {
      if (openedTabTitle) {
        await closeMainAreaTab(page, openedTabTitle);
      }
      await closeAllMainAreaTabs(page, 'Notebook Templates');
    }
  });

  test('Can open multiple Notebook Templates tabs, preserve filter state, and close cleanly', async ({
    page
  }) => {
    try {
      // Open first Notebook Templates tab
      await navigateToNotebookTemplates(page);
      const tabs = page.locator('.lm-TabBar-tab, .p-TabBar-tab', {
        hasText: 'Notebook Templates'
      });
      await expect(tabs).toHaveCount(1);

      const table = page.locator('table.clusters-list-table:visible');
      const hasTable = await table.isVisible();
      const visibleFilter = page.locator('input.filter-section-part:visible');
      let appliedFilter = '';

      if (hasTable) {
        appliedFilter = (
          await getTemplateRows(page).first().locator('td').nth(1).innerText()
        ).trim();
        await visibleFilter.fill(appliedFilter);
        await expect(visibleFilter).toHaveValue(appliedFilter);
      }

      // Open a second Notebook Templates tab from Launcher
      await navigateToNotebookTemplates(page);
      await expect(tabs).toHaveCount(2);

      if (hasTable && (await table.isVisible())) {
        // New tab starts unfiltered
        await expect(visibleFilter).toHaveValue('');

        // Switch back to the previously opened (inactive) tab — JupyterLab inserts the
        // new tab directly after Launcher, pushing the first tab after it
        const firstTab = page
          .getByRole('main')
          .getByRole('tab', { name: 'Notebook Templates', selected: false })
          .first();
        await firstTab.click();
        await expect(visibleFilter).toHaveValue(appliedFilter);
      }

      // Close both tabs and verify they are removed
      await closeAllMainAreaTabs(page, 'Notebook Templates');
      await expect(tabs).toHaveCount(0);
    } finally {
      await closeAllMainAreaTabs(page, 'Notebook Templates');
    }
  });

  test('Can verify Notebook Templates page renders properly in Dark and Light themes', async ({
    page
  }) => {
    try {
      await navigateToNotebookTemplates(page);
      const table = page.locator('table.clusters-list-table:visible');
      const hasTable = await table.isVisible();

      // Switch to JupyterLab Dark theme and verify UI stays visible and usable
      await switchTheme(page, 'JupyterLab Dark');
      if (hasTable) {
        await expect(table).toBeVisible();
        await expect(page.getByPlaceholder('Filter Table')).toBeVisible();
        for (const header of TABLE_HEADERS) {
          await expect(
            table.getByRole('columnheader', { name: header, exact: true })
          ).toBeVisible();
        }
        await expect(
          getTemplateRows(page)
            .first()
            .getByRole('button', { name: 'Use notebook template' })
        ).toBeVisible();
      } else {
        await expect(page.getByText('No rows to display')).toBeVisible();
      }

      // Switch back to JupyterLab Light theme
      await switchTheme(page, 'JupyterLab Light');
      if (hasTable) {
        await expect(table).toBeVisible();
      } else {
        await expect(page.getByText('No rows to display')).toBeVisible();
      }
    } finally {
      await page.keyboard.press('Escape').catch(() => {});
      const currentTheme = await page
        .locator('body')
        .getAttribute('data-jp-theme-name');
      if (currentTheme && currentTheme !== 'JupyterLab Light') {
        await switchTheme(page, 'JupyterLab Light').catch(() => {});
      }
      await closeAllMainAreaTabs(page, 'Notebook Templates');
    }
  });
});