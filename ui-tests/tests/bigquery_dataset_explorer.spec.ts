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
import { Page } from '@playwright/test';

// Constants for test timeouts and UI headers
const TEST_TIMEOUT = 5 * 60 * 1000;

const DATASET_ROW_HEADERS = [
  'Dataset ID',
  'Created',
  'Default table expiration',
  'Last modified',
  'Data location',
  'Description',
  'Default collation',
  'Default rounding mode',
  'Time travel window',
  'Storage billing model',
  'Case insensitive'
];

const TABLE_HEADERS = [
  'Table ID',
  'Created',
  'Last modified',
  'Table expiration',
  'Data location',
  'Default collation',
  'Default rounding mode',
  'Description',
  'Case insensitive'
];

const SCHEMA_HEADERS = [
  'Field name',
  'Type',
  'Mode',
  'Key',
  'Collation',
  'Default Value',
  'Policy Tags',
  'Data Policies',
  'Description'
];

/**
 * Checks if BigQuery integration is enabled in plugin settings.
 */
async function isBigQueryIntegrationEnabled(page: Page): Promise<boolean> {
  const response = await page.request.get('http://localhost:8888/dataproc-plugin/settings');
  expect(response.ok()).toBeTruthy();
  const settings = await response.json();
  return Boolean(settings.enable_bigquery_integration);
}

/**
 * Navigates to the Dataset Explorer - BigQuery tab and waits for the tree view to load.
 */
async function openDatasetExplorer(page: Page): Promise<void> {
  const isEnabled = await isBigQueryIntegrationEnabled(page);
  test.skip(!isEnabled, 'BigQuery integration is disabled in settings');

  const tab = page.getByRole('tab', { name: 'Dataset Explorer - BigQuery' });
  await expect(tab).toBeVisible();
  await tab.click();

  // Wait for initial datasets loading indicator to disappear and tree to populate
  await page.getByText('Loading datasets').first().waitFor({ state: 'hidden' });
  await expect(page.locator('div[role="treeitem"].caret-icon.down').first()).toBeVisible();

  // Wait for network activity to settle to ensure consistency and avoid flaky issues
  await page.waitForLoadState('networkidle');
}

/**
 * Expands the first project (e.g. bigquery-public-data) in the tree.
 */
async function expandFirstProject(page: Page): Promise<void> {
  const projectCaret = page.locator('div[role="treeitem"].caret-icon.down').first();
  await projectCaret.click();
  const firstDataset = page.locator('div[role="treeitem"][aria-level="2"]').first();
  await expect(firstDataset).toBeVisible();
}

/**
 * Expands the first dataset under the first project in the tree.
 */
async function expandFirstDataset(page: Page): Promise<void> {
  await expandFirstProject(page);
  const datasetRow = page.locator('div[role="treeitem"][aria-level="2"]').first();
  const datasetCaret = datasetRow.locator('.caret-icon.down');
  await datasetCaret.click();
  await page.getByTestId('loader').first().waitFor({ state: 'detached' }).catch(() => { });
  const firstTable = page.locator('div[role="treeitem"][aria-level="3"]').first();
  await expect(firstTable).toBeVisible();
}

/**
 * Expands the first table under the first dataset in the tree to show columns.
 */
async function expandFirstTable(page: Page): Promise<void> {
  await expandFirstDataset(page);
  const tableRow = page.locator('div[role="treeitem"][aria-level="3"]').first();
  const tableCaret = tableRow.locator('.caret-icon.down');
  await tableCaret.click();
  await page.getByTestId('loader').first().waitFor({ state: 'detached' }).catch(() => { });
  const firstColumn = page.locator('div[role="treeitem"][aria-level="4"]').first();
  await expect(firstColumn).toBeVisible();
}

/**
 * Waits for the debounced search spinner to appear (if triggered) and finish.
 */
async function waitForSearchComplete(page: Page): Promise<void> {
  const searchLoader = page
    .locator('.search-field [aria-label="Loading Spinner"]')
    .first();
  const appeared = await searchLoader
    .waitFor({ state: 'visible', timeout: 2500 })
    .then(() => true)
    .catch(() => false);
  if (appeared) {
    await searchLoader.waitFor({ state: 'detached', timeout: 30000 });
  }
  await page.waitForLoadState('networkidle');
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

test.describe('bigquery-dataset-explorer', () => {
  test.beforeEach(() => {
    test.setTimeout(TEST_TIMEOUT);
  });

  test('Sanity : Dataset Explorer', async ({ page }) => {
    // Open Dataset Explorer tab and expand the first project
    await openDatasetExplorer(page);
    await expandFirstProject(page);

    // Click on the first dataset displayed to view its details
    const firstDataset = page.locator('div[role="treeitem"][aria-level="2"]').first();
    const datasetName = (await firstDataset.locator('div[title]').innerText()).trim();
    await firstDataset.click();

    // Wait for the dataset details to load and verify visible headers and values
    await page.getByText('Loading dataset details').waitFor({ state: 'hidden' });
    await expect(page.getByText('Dataset info', { exact: true })).toBeVisible();
    for (const header of DATASET_ROW_HEADERS) {
      await expect(page.getByRole('cell', { name: header, exact: true })).toBeVisible();
    }
    const datasetIdRow = page.locator('table.db-table tr.tr-row', {
      has: page.getByRole('cell', { name: 'Dataset ID', exact: true })
    });
    await expect(datasetIdRow.locator('td').nth(1)).toContainText(datasetName);

    // Expand the dataset caret to show its tables
    await firstDataset.locator('.caret-icon.down').click();
    await page.getByTestId('loader').first().waitFor({ state: 'detached' });

    // Click on the first table displayed
    const firstTable = page.locator('div[role="treeitem"][aria-level="3"]').first();
    await expect(firstTable).toBeVisible();
    const tableName = (await firstTable.locator('div[title]').innerText()).trim();
    await firstTable.click();

    // Wait for the table details to load and verify visible headers and values
    await page.getByText('Loading table details').waitFor({ state: 'hidden' });
    await expect(page.getByText('Table info')).toBeVisible();
    for (const header of TABLE_HEADERS) {
      await expect(page.getByRole('cell', { name: header, exact: true })).toBeVisible();
    }
    const tableIdRow = page.locator('table.db-table tr.tr-row', {
      has: page.getByRole('cell', { name: 'Table ID', exact: true })
    });
    await expect(tableIdRow.locator('td').nth(1)).toContainText(tableName);

    // Navigate to the Schema tab and verify column headers and populated schema rows
    await page.getByText('Schema', { exact: true }).click();
    for (const header of SCHEMA_HEADERS) {
      await expect(page.getByRole('columnheader', { name: header, exact: true })).toBeVisible();
    }
    const schemaRows = page.locator('table.big-query-schema-table tbody tr');
    const schemaRowCount = await schemaRows.count();
    expect(schemaRowCount).toBeGreaterThan(0);
    await expect(schemaRows.first().locator('td').nth(0)).not.toBeEmpty();
    await expect(schemaRows.first().locator('td').nth(1)).not.toBeEmpty();

    // Navigate to the Preview tab and verify data presence or empty state
    await page.getByText('Preview', { exact: true }).click();
    await page.getByText('Loading Preview Data').waitFor({ state: 'hidden' });

    const previewTable = page.locator('table.clusters-list-table');
    if (await previewTable.isVisible()) {
      const rowCount = await previewTable.locator('tr').count();
      expect(rowCount).toBeGreaterThan(0);

      // Verify preview pagination controls if total rows >= 50
      const paginationView = page.locator('.pagination-parent-view');
      if (await paginationView.isVisible()) {
        await expect(paginationView.getByText('Rows per page:')).toBeVisible();
        await expect(paginationView.locator('.page-display-part')).toContainText('1 -');

        const nextPageButton = paginationView.locator('.page-move-button').nth(1);
        const isNextDisabled = await nextPageButton.evaluate(el =>
          el.classList.contains('disabled')
        );
        if (!isNextDisabled) {
          await nextPageButton.click();
          await page.getByText('Loading Preview').waitFor({ state: 'hidden' }).catch(() => {});
          await page.getByText('Loading Preview Data').waitFor({ state: 'hidden' }).catch(() => {});
          await expect(paginationView.locator('.page-display-part')).toContainText('51 -');

          const prevPageButton = paginationView.locator('.page-move-button').nth(0);
          await prevPageButton.click();
          await page.getByText('Loading Preview').waitFor({ state: 'hidden' }).catch(() => {});
          await page.getByText('Loading Preview Data').waitFor({ state: 'hidden' }).catch(() => {});
          await expect(paginationView.locator('.page-display-part')).toContainText('1 -');
        }
      }
    } else {
      await expect(page.getByText('No rows to display')).toBeVisible();
    }

    // Switch back to the Details tab and verify Table info is rendered again
    await page.getByText('Details', { exact: true }).click();
    await page.getByText('Loading table details').waitFor({ state: 'hidden' });
    await expect(page.getByText('Table info')).toBeVisible();
  });

  test('Can verify search field and refresh button', async ({ page }) => {
    // Open Dataset Explorer tab
    await openDatasetExplorer(page);

    // Check austin_311 is not visible before searching
    const austin311Item = page.locator('[role="treeitem"][title="austin_311"]');
    await expect(austin311Item).not.toBeVisible();

    // Fill in keyword search
    const searchInput = page.getByPlaceholder('Enter your keyword to search').first();
    await expect(searchInput).toBeVisible();
    await searchInput.click();
    await searchInput.fill('austin_311');
    await waitForSearchComplete(page);

    // Check austin_311 is visible in search results and can be clicked to open details
    await expect(austin311Item).toBeVisible({ timeout: 10000 });
    await austin311Item.click();
    await page.getByText('Loading dataset details').waitFor({ state: 'hidden' });
    await expect(page.getByText('Dataset info', { exact: true })).toBeVisible();

    // Click refresh button to reload tree
    const refreshButton = page.locator('.dataset-explorer-refresh').first();
    await expect(refreshButton).toBeVisible();
    await refreshButton.click();

    // Wait for refresh spinner if it triggers
    const refreshLoader = page
      .locator('.dataset-explorer-refresh [aria-label="Loading Spinner"]')
      .first();
    if (
      await refreshLoader
        .waitFor({ state: 'visible', timeout: 2000 })
        .then(() => true)
        .catch(() => false)
    ) {
      await refreshLoader.waitFor({ state: 'detached' });
    }

    // Verify austin_311 is no longer visible after refresh
    await expect(austin311Item).not.toBeVisible();
  });

  test('Can expand table in tree view to display columns and data types matching schema tab', async ({
    page
  }) => {
    // Open Dataset Explorer and expand down to table columns
    await openDatasetExplorer(page);
    await expandFirstTable(page);

    // Verify columns (Level 4 tree items) and column data types are rendered
    const columnItems = page.locator('div[role="treeitem"][aria-level="4"]');
    const columnCount = await columnItems.count();
    expect(columnCount).toBeGreaterThan(0);

    const firstColumnName = (
      await columnItems.first().locator('div[title]').first().innerText()
    ).trim();
    const firstColumnType = columnItems.first().locator('.dpms-column-type-text');
    await expect(firstColumnType).toBeVisible();
    const typeText = (await firstColumnType.innerText()).trim();
    expect(typeText.length).toBeGreaterThan(0);

    // Open table details and verify Schema tab rows match the tree columns
    const firstTable = page.locator('div[role="treeitem"][aria-level="3"]').first();
    await firstTable.click();
    await page.getByText('Loading table details').waitFor({ state: 'hidden' });
    await page.getByText('Schema', { exact: true }).click();

    const schemaRows = page.locator('table.big-query-schema-table tbody tr');
    await expect(schemaRows).toHaveCount(columnCount);
    await expect(schemaRows.first().locator('td').nth(0)).toHaveText(firstColumnName);
    await expect(schemaRows.first().locator('td').nth(1)).toHaveText(typeText);
  });

  test('Can query table from context menu to create BigQuery notebook', async ({ page }) => {
    // Open Dataset Explorer and expand to tables
    await openDatasetExplorer(page);
    await expandFirstDataset(page);

    const projectName = (
      await page.locator('div[role="treeitem"][aria-level="1"]').first().locator('div[title]').innerText()
    ).trim();
    const datasetName = (
      await page.locator('div[role="treeitem"][aria-level="2"]').first().locator('div[title]').innerText()
    ).trim();
    const tableItem = page.locator('div[role="treeitem"][aria-level="3"]').first().locator('div[title]');
    const tableName = (await tableItem.innerText()).trim();

    // Right-click on the first table item
    await tableItem.click({ button: 'right' });

    // Verify context menu options
    const queryTableMenu = page.getByRole('menuitem', { name: 'Query table' });
    await expect(queryTableMenu).toBeVisible();
    await expect(page.getByRole('menuitem', { name: 'Open table details' })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: 'Copy table ID' })).toBeVisible();

    // Click 'Query table'
    await queryTableMenu.click();

    // Verify notebook is created and pre-filled with BigQuery magics and exact table query cell
    const notebook = page.locator('.jp-Notebook');
    await expect(notebook).toBeVisible({ timeout: 15000 });
    await expect(notebook).toContainText('%load_ext bigquery_magics');
    await expect(notebook).toContainText('%%bqsql');
    await expect(notebook).toContainText(
      `select * from \`${projectName}.${datasetName}.${tableName}\` limit 20`
    );

    // Close the created notebook tab to clean up
    const activeTabClose = page
      .locator(
        '.lm-TabBar-tab.jp-mod-current .lm-TabBar-tabCloseIcon, .p-TabBar-tab.p-mod-current .p-TabBar-tabCloseIcon'
      )
      .first();
    if (await activeTabClose.isVisible().catch(() => false)) {
      await activeTabClose.click();
      const discardButton = page.getByRole('button', { name: 'Discard' });
      if (
        await discardButton
          .waitFor({ state: 'visible', timeout: 2000 })
          .then(() => true)
          .catch(() => false)
      ) {
        await discardButton.click();
      }
    }
  });

  test('Can open table details from context menu', async ({ page }) => {
    // Open Dataset Explorer and expand to tables
    await openDatasetExplorer(page);
    await expandFirstDataset(page);

    // Right-click on the first table item and select 'Open table details'
    const tableItem = page.locator('div[role="treeitem"][aria-level="3"]').first().locator('div[title]');
    await tableItem.click({ button: 'right' });

    const openDetailsMenu = page.getByRole('menuitem', { name: 'Open table details' });
    await expect(openDetailsMenu).toBeVisible();
    await openDetailsMenu.click();

    // Wait for the table details to load and verify headers
    await page.getByText('Loading table details').waitFor({ state: 'hidden' });
    await expect(page.getByText('Table info')).toBeVisible();
    for (const header of TABLE_HEADERS) {
      await expect(page.getByRole('cell', { name: header, exact: true })).toBeVisible();
    }
  });

  test('Can copy table ID from context menu and verify clipboard value', async ({ page }) => {
    // Open Dataset Explorer and expand to tables
    await openDatasetExplorer(page);
    await expandFirstDataset(page);

    // Spy on navigator.clipboard.writeText to deterministically capture copied table ID
    await page.evaluate(() => {
      (window as any).__copiedTableId = '';
      const origClipboard = navigator.clipboard;
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          ...origClipboard,
          writeText: async (text: string) => {
            (window as any).__copiedTableId = text;
          }
        },
        configurable: true
      });
    });

    const projectName = (
      await page.locator('div[role="treeitem"][aria-level="1"]').first().locator('div[title]').innerText()
    ).trim();
    const datasetName = (
      await page.locator('div[role="treeitem"][aria-level="2"]').first().locator('div[title]').innerText()
    ).trim();
    const tableItem = page.locator('div[role="treeitem"][aria-level="3"]').first().locator('div[title]');
    const tableName = (await tableItem.innerText()).trim();

    // Right-click on the first table item and click 'Copy table ID'
    await tableItem.click({ button: 'right' });

    const copyIdMenu = page.getByRole('menuitem', { name: 'Copy table ID' });
    await expect(copyIdMenu).toBeVisible();
    await copyIdMenu.click();

    // Verify context menu is dismissed and exact full table ID was copied
    await expect(copyIdMenu).not.toBeVisible();
    const copiedText = await page.evaluate(() => (window as any).__copiedTableId);
    expect(copiedText).toBe(`${projectName}.${datasetName}.${tableName}`);
  });

  test('Can clear search input using clear button and via keyboard backspace', async ({
    page
  }) => {
    // Open Dataset Explorer tab
    await openDatasetExplorer(page);

    const searchInput = page.getByPlaceholder('Enter your keyword to search').first();
    const austin311Item = page.locator('[role="treeitem"][title="austin_311"]');
    await expect(searchInput).toBeVisible();

    // 1. Search and wait for results to render before clicking clear button
    await searchInput.click();
    await searchInput.fill('austin_311');
    await waitForSearchComplete(page);
    await expect(austin311Item).toBeVisible({ timeout: 10000 });

    const clearButton = page.locator('.search-clear-icon').first();
    await expect(clearButton).toBeVisible();
    await clearButton.click();

    // Verify search input is cleared and project tree items are restored
    await expect(searchInput).toHaveValue('');
    await expect(clearButton).not.toBeVisible();
    await expect(austin311Item).not.toBeVisible();
    await expect(page.locator('div[role="treeitem"].caret-icon').first()).toBeVisible();

    // 2. Search again and clear via keyboard (emptying input to length 0)
    await searchInput.fill('austin_311');
    await waitForSearchComplete(page);
    await expect(austin311Item).toBeVisible({ timeout: 10000 });

    await searchInput.fill('');
    await expect(searchInput).toHaveValue('');
    await expect(clearButton).not.toBeVisible();
    await expect(austin311Item).not.toBeVisible();
    await expect(page.locator('div[role="treeitem"].caret-icon').first()).toBeVisible();
  });

  test('Does not trigger search when keyword has fewer than 3 characters', async ({
    page
  }) => {
    await openDatasetExplorer(page);

    let searchApiCalled = false;
    await page.route('**/dataproc-plugin/bigQuerySearch*', async route => {
      searchApiCalled = true;
      await route.continue();
    });

    const searchInput = page.getByPlaceholder('Enter your keyword to search').first();
    await searchInput.click();
    await searchInput.fill('au');

    // Wait past the 1000ms debounce window
    await page.waitForTimeout(1500);

    expect(searchApiCalled).toBe(false);
    // Initial project tree should remain visible
    await expect(page.locator('div[role="treeitem"][aria-level="1"]').first()).toBeVisible();

    await page.unroute('**/dataproc-plugin/bigQuerySearch*');
  });

  test('Can search for table-level results and open table details from search tree', async ({
    page
  }) => {
    await openDatasetExplorer(page);

    const searchInput = page.getByPlaceholder('Enter your keyword to search').first();
    await searchInput.click();
    await searchInput.fill('311_service_requests');
    await waitForSearchComplete(page);

    // Verify project (level 1), dataset (level 2), and table (level 3) nodes are rendered in search mode
    const tableSearchResult = page
      .locator('div[role="treeitem"][aria-level="3"]')
      .first();
    await expect(tableSearchResult).toBeVisible({ timeout: 15000 });

    // Click the table in the search tree to open its Table info tab
    await tableSearchResult.click();
    await page.getByText('Loading table details').waitFor({ state: 'hidden' });
    await expect(page.getByText('Table info')).toBeVisible();

    // Verify search tree nodes can be collapsed and re-expanded while searchTerm is active
    const datasetCaretInSearch = page
      .locator('div[role="treeitem"][aria-level="2"]')
      .first()
      .locator('.caret-icon');
    await datasetCaretInSearch.click();
    await expect(tableSearchResult).not.toBeVisible();
    await datasetCaretInSearch.click();
    await expect(tableSearchResult).toBeVisible();
  });

  test('Can search with non-matching keyword and verify empty results', async ({ page }) => {
    // Open Dataset Explorer tab
    await openDatasetExplorer(page);

    // Confirm initial project items are rendered in the BigQuery tree before searching
    const level1Items = page.locator('.dataset-tree div[role="treeitem"][aria-level="1"]');
    const level2Items = page.locator('.dataset-tree div[role="treeitem"][aria-level="2"]');
    await expect(level1Items.first()).toBeVisible();

    const nonMatchingKeyword = 'nonexistent_dataset_query_xyz123';
    let capturedSearchRequest = false;

    try {
      // Return the backend empty-search payload ({}) deterministically so live Dataplex
      // semantic/token search latency or partial matches cannot flake the empty-state assertion
      await page.route('**/dataproc-plugin/bigQuerySearch*', async route => {
        if (
          route.request().method() === 'POST' &&
          route.request().url().includes(`search_string=${nonMatchingKeyword}`)
        ) {
          capturedSearchRequest = true;
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({})
          });
          return;
        }
        await route.continue();
      });

      // Register response listener before filling input so the 1000ms debounced search POST is awaited
      const searchResponsePromise = page.waitForResponse(
        res =>
          res.request().method() === 'POST' &&
          res.url().includes('/dataproc-plugin/bigQuerySearch') &&
          res.url().includes(`search_string=${nonMatchingKeyword}`),
        { timeout: 15000 }
      );

      // Fill in non-existent search keyword
      const searchInput = page.getByPlaceholder('Enter your keyword to search').first();
      await expect(searchInput).toBeVisible();
      await searchInput.click();
      await searchInput.fill(nonMatchingKeyword);

      const searchResponse = await searchResponsePromise;
      expect(searchResponse.status()).toBe(200);
      expect(capturedSearchRequest).toBe(true);

      // Verify search spinner clears and tree is emptied (no level-1 project or level-2 dataset items)
      await expect(
        page.locator('.search-field [aria-label="Loading Spinner"]')
      ).toHaveCount(0, { timeout: 10000 });
      await expect(level1Items).toHaveCount(0, { timeout: 10000 });
      await expect(level2Items).toHaveCount(0, { timeout: 10000 });
    } finally {
      await page.unroute('**/dataproc-plugin/bigQuerySearch*');
    }
  });

  test('Can close, reopen, and open multiple concurrent dataset and table details tabs', async ({
    page
  }) => {
    // Open Dataset Explorer and expand project
    await openDatasetExplorer(page);
    await expandFirstProject(page);

    const datasets = page.locator('div[role="treeitem"][aria-level="2"]');
    const firstDataset = datasets.nth(0);
    const datasetName = (await firstDataset.locator('div[title]').innerText()).trim();
    await firstDataset.click();
    await page.getByText('Loading dataset details').waitFor({ state: 'hidden' });
    await expect(page.getByText('Dataset info', { exact: true })).toBeVisible();

    // Clicking the same dataset again should not open a duplicate tab
    await firstDataset.click();
    await expect(page.locator('.lm-TabBar-tab, .p-TabBar-tab', { hasText: datasetName })).toHaveCount(1);

    // Clicking a second distinct dataset opens a second dataset tab concurrently
    if ((await datasets.count()) > 1) {
      const secondDataset = datasets.nth(1);
      const secondDatasetName = (await secondDataset.locator('div[title]').innerText()).trim();
      await secondDataset.click();
      const secondDatasetTab = page
        .locator('.lm-TabBar-tab, .p-TabBar-tab', { hasText: secondDatasetName })
        .first();
      await expect(secondDatasetTab).toBeVisible();
      await secondDatasetTab.locator('.lm-TabBar-tabCloseIcon, .p-TabBar-tabCloseIcon').click();
      await expect(
        page.locator('.lm-TabBar-tab, .p-TabBar-tab', { hasText: secondDatasetName })
      ).not.toBeVisible();
    }

    // Verify the first dataset tab in the main area tab bar and close it
    const datasetTab = page.locator('.lm-TabBar-tab, .p-TabBar-tab', { hasText: datasetName }).first();
    await expect(datasetTab).toBeVisible();
    await datasetTab.locator('.lm-TabBar-tabCloseIcon, .p-TabBar-tabCloseIcon').click();
    await expect(page.locator('.lm-TabBar-tab, .p-TabBar-tab', { hasText: datasetName })).not.toBeVisible();

    // Reopen dataset details from tree and verify it opens again
    await firstDataset.click();
    await page.getByText('Loading dataset details').waitFor({ state: 'hidden' });
    await expect(page.getByText('Dataset info', { exact: true })).toBeVisible();

    // Expand dataset to show tables
    const datasetCaret = firstDataset.locator('.caret-icon.down');
    await datasetCaret.click();
    await page.getByTestId('loader').first().waitFor({ state: 'detached' }).catch(() => {});

    // Click on the first table to open its details
    const tables = page.locator('div[role="treeitem"][aria-level="3"]');
    const firstTable = tables.first();
    const tableName = (await firstTable.locator('div[title]').innerText()).trim();
    await firstTable.click();
    await page.getByText('Loading table details').waitFor({ state: 'hidden' });
    await expect(page.getByText('Table info')).toBeVisible();

    // Clicking the same table again should not open a duplicate tab
    await firstTable.click();
    await expect(page.locator('.lm-TabBar-tab, .p-TabBar-tab', { hasText: tableName })).toHaveCount(1);

    // Verify the table tab in the main area tab bar and close it
    const tableTab = page.locator('.lm-TabBar-tab, .p-TabBar-tab', { hasText: tableName }).first();
    await expect(tableTab).toBeVisible();
    await tableTab.locator('.lm-TabBar-tabCloseIcon, .p-TabBar-tabCloseIcon').click();
    await expect(page.locator('.lm-TabBar-tab, .p-TabBar-tab', { hasText: tableName })).not.toBeVisible();

    // Reopen table details from tree and verify it opens again
    await firstTable.click();
    await page.getByText('Loading table details').waitFor({ state: 'hidden' });
    await expect(page.getByText('Table info')).toBeVisible();
  });

  test('Can collapse and re-expand tree nodes', async ({ page }) => {
    // Open Dataset Explorer
    await openDatasetExplorer(page);

    // Locate project caret (initially down / closed)
    const projectCaret = page.locator('div[role="treeitem"].caret-icon').first();

    // 1. Expand Project
    await projectCaret.click();
    await page.waitForLoadState('networkidle');
    const firstDataset = page.locator('div[role="treeitem"][aria-level="2"]').first();
    await expect(firstDataset).toBeVisible();

    // 2. Collapse Project
    await projectCaret.click();
    await expect(firstDataset).not.toBeVisible();

    // 3. Re-expand Project (uses cached dataset list)
    await projectCaret.click();
    await expect(firstDataset).toBeVisible();

    // 4. Expand Dataset
    const datasetRow = page.locator('div[role="treeitem"][aria-level="2"]').first();
    const datasetCaret = datasetRow.locator('.caret-icon');
    await datasetCaret.click();
    await page.getByTestId('loader').first().waitFor({ state: 'detached' }).catch(() => {});
    const firstTable = page.locator('div[role="treeitem"][aria-level="3"]').first();
    await expect(firstTable).toBeVisible();

    // 5. Collapse Dataset
    await datasetCaret.click();
    await expect(firstTable).not.toBeVisible();

    // 6. Re-expand Dataset
    await datasetCaret.click();
    await expect(firstTable).toBeVisible();
  });

  test('Context menu only opens on table nodes (not project, dataset, or column) and closes on Escape', async ({
    page
  }) => {
    await openDatasetExplorer(page);
    await expandFirstTable(page);

    const queryTableMenu = page.getByRole('menuitem', { name: 'Query table' });

    // Right-clicking on a Project node (level 1) should not open the table context menu
    const projectItem = page.locator('div[role="treeitem"][aria-level="1"]').first().locator('div[title]');
    await projectItem.click({ button: 'right' });
    await expect(queryTableMenu).not.toBeVisible();

    // Right-clicking on a Dataset node (level 2) should not open the table context menu
    const datasetItem = page.locator('div[role="treeitem"][aria-level="2"]').first().locator('div[title]');
    await datasetItem.click({ button: 'right' });
    await expect(queryTableMenu).not.toBeVisible();

    // Right-clicking on a Column node (level 4) should not open the table context menu
    const columnItem = page
      .locator('div[role="treeitem"][aria-level="4"]')
      .first()
      .locator('div[title]')
      .first();
    await columnItem.click({ button: 'right' });
    await expect(queryTableMenu).not.toBeVisible();

    // Right-clicking on a Table node (level 3) opens the context menu, and Escape dismisses it
    const tableItem = page.locator('div[role="treeitem"][aria-level="3"]').first().locator('div[title]');
    await tableItem.click({ button: 'right' });
    await expect(queryTableMenu).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(queryTableMenu).not.toBeVisible();
  });

  test('Can navigate all preview pagination controls, change rows per page, hide pagination under 50 rows, and render null/object values', async ({
    page
  }) => {
    await openDatasetExplorer(page);
    await expandFirstDataset(page);

    let mockTotalRows = 235;
    try {
      // Mock 2-column table schema so preview columns match mocked row fields
      await page.route('**/dataproc-plugin/bigQueryTableInfo*', async route => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 'mock-project:mock_dataset.paginated_table',
            location: 'US',
            schema: {
              fields: [
                { name: 'nullable_col', type: 'STRING', mode: 'NULLABLE' },
                { name: 'object_col', type: 'RECORD', mode: 'NULLABLE' }
              ]
            }
          })
        });
      });

      // Mock bigQueryPreview with configurable totalRows, including null and nested object values
      await page.route('**/dataproc-plugin/bigQueryPreview*', async route => {
        const url = new URL(route.request().url());
        const maxResults = Number(url.searchParams.get('max_results') || '50');
        const startIndex = Number(url.searchParams.get('start_index') || '0');
        const count = Math.min(maxResults, Math.max(0, mockTotalRows - startIndex));

        const rows = Array.from({ length: count }, (_, idx) => ({
          f: [
            { v: idx === 0 ? null : `val_${startIndex + idx + 1}` },
            { v: idx === 0 ? { nested: 'obj' } : `${startIndex + idx + 1}` }
          ]
        }));

        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            totalRows: String(mockTotalRows),
            rows
          })
        });
      });

      const firstTable = page.locator('div[role="treeitem"][aria-level="3"]').first();
      const tableName = (await firstTable.locator('div[title]').innerText()).trim();
      await firstTable.click();
      await page.getByText('Loading table details').waitFor({ state: 'hidden' });

      await page.getByText('Preview', { exact: true }).click();
      await page.getByText('Loading Preview Data').waitFor({ state: 'hidden' }).catch(() => {});

      const paginationView = page.locator('.pagination-parent-view');
      await expect(paginationView).toBeVisible();
      await expect(paginationView.locator('.page-display-part')).toHaveText('1 - 50 of 235');

      // Verify null and JSON-stringified object values are rendered in the preview table
      const firstRowCells = page.locator('table.clusters-list-table tbody tr').first().locator('td');
      await expect(firstRowCells.nth(0)).toHaveText('null');
      await expect(firstRowCells.nth(1)).toHaveText(JSON.stringify({ nested: 'obj' }));

      const firstPageBtn = paginationView.locator('.page-move-button-preview').nth(0);
      const prevPageBtn = paginationView.locator('.page-move-button').nth(0);
      const nextPageBtn = paginationView.locator('.page-move-button').nth(1);
      const lastPageBtn = paginationView.locator('.page-move-button-preview').nth(1);

      // On page 1, First and Previous buttons are disabled while Next and Last are enabled
      await expect(firstPageBtn).toHaveClass(/disabled/);
      await expect(prevPageBtn).toHaveClass(/disabled/);
      await expect(nextPageBtn).not.toHaveClass(/disabled/);
      await expect(lastPageBtn).not.toHaveClass(/disabled/);

      // Next page -> 51 - 100 of 235
      await nextPageBtn.click();
      await expect(paginationView.locator('.page-display-part')).toHaveText('51 - 100 of 235');
      await expect(firstPageBtn).not.toHaveClass(/disabled/);
      await expect(prevPageBtn).not.toHaveClass(/disabled/);

      // Previous page -> 1 - 50 of 235
      await prevPageBtn.click();
      await expect(paginationView.locator('.page-display-part')).toHaveText('1 - 50 of 235');
      await expect(prevPageBtn).toHaveClass(/disabled/);

      // Last page -> 201 - 235 of 235 (Next and Last disabled)
      await lastPageBtn.click();
      await expect(paginationView.locator('.page-display-part')).toHaveText('201 - 235 of 235');
      await expect(nextPageBtn).toHaveClass(/disabled/);
      await expect(lastPageBtn).toHaveClass(/disabled/);

      // First page -> 1 - 50 of 235
      await firstPageBtn.click();
      await expect(paginationView.locator('.page-display-part')).toHaveText('1 - 50 of 235');
      await expect(firstPageBtn).toHaveClass(/disabled/);

      // Change Rows per page to 100 -> 1 - 100 of 235
      await paginationView.locator('.page-size-selection').click();
      await page.getByRole('option', { name: '100', exact: true }).click();
      await expect(paginationView.locator('.page-display-part')).toHaveText('1 - 100 of 235');

      // Change Rows per page to 200 -> 1 - 200 of 235
      await paginationView.locator('.page-size-selection').click();
      await page.getByRole('option', { name: '200', exact: true }).click();
      await expect(paginationView.locator('.page-display-part')).toHaveText('1 - 200 of 235');

      // Close and reopen table with < 50 rows and verify pagination controls are hidden
      const tableTab = page
        .locator('.lm-TabBar-tab, .p-TabBar-tab', { hasText: tableName })
        .first();
      await tableTab.locator('.lm-TabBar-tabCloseIcon, .p-TabBar-tabCloseIcon').click();
      await expect(
        page.locator('.lm-TabBar-tab, .p-TabBar-tab', { hasText: tableName })
      ).not.toBeVisible();

      mockTotalRows = 10;
      await firstTable.click();
      await page.getByText('Loading table details').waitFor({ state: 'hidden' });
      await page.getByText('Preview', { exact: true }).click();
      await page.getByText('Loading Preview Data').waitFor({ state: 'hidden' }).catch(() => {});

      await expect(page.locator('table.clusters-list-table tbody tr')).toHaveCount(10);
      await expect(paginationView).not.toBeVisible();
    } finally {
      await page.unroute('**/dataproc-plugin/bigQueryTableInfo*');
      await page.unroute('**/dataproc-plugin/bigQueryPreview*');
    }
  });

  test('Displays empty state when table schema or preview has no rows', async ({ page }) => {
    await openDatasetExplorer(page);
    await expandFirstDataset(page);

    // 1. Mock empty schema response
    let returnEmptySchema = true;
    await page.route('**/dataproc-plugin/bigQueryTableInfo*', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'mock-project:mock_dataset.empty_table',
          location: 'US',
          schema: {
            fields: returnEmptySchema
              ? []
              : [{ name: 'col1', type: 'STRING', mode: 'NULLABLE' }]
          }
        })
      });
    });

    await page.route('**/dataproc-plugin/bigQueryPreview*', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ totalRows: 0 })
      });
    });

    const firstTable = page.locator('div[role="treeitem"][aria-level="3"]').first();
    const tableName = (await firstTable.locator('div[title]').innerText()).trim();
    await firstTable.click();
    await page.getByText('Loading table details').waitFor({ state: 'hidden' });

    // Schema tab with 0 fields should show 'No rows to display'
    await page.getByText('Schema', { exact: true }).click();
    await expect(page.getByText('No rows to display')).toBeVisible();

    // Close table tab, switch to non-empty schema with 0 preview rows, and verify Preview empty state
    const tableTab = page.locator('.lm-TabBar-tab, .p-TabBar-tab', { hasText: tableName }).first();
    await tableTab.locator('.lm-TabBar-tabCloseIcon, .p-TabBar-tabCloseIcon').click();

    returnEmptySchema = false;
    await firstTable.click();
    await page.getByText('Loading table details').waitFor({ state: 'hidden' });
    await page.getByText('Preview', { exact: true }).click();
    await page.getByText('Loading Preview Data').waitFor({ state: 'hidden' }).catch(() => {});
    await expect(page.getByText('No rows to display')).toBeVisible();

    await page.unroute('**/dataproc-plugin/bigQueryTableInfo*');
    await page.unroute('**/dataproc-plugin/bigQueryPreview*');
  });

  test('Displays error banner when BigQuery API is not enabled for the project', async ({
    page
  }) => {
    await openDatasetExplorer(page);

    // Intercept checkApiEnabled to simulate BigQuery API disabled on refresh
    await page.route('**/dataproc-plugin/checkApiEnabled*', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ is_enabled: false })
      });
    });

    const refreshButton = page.locator('.dataset-explorer-refresh').first();
    await refreshButton.click();

    await expect(
      page.getByText('Bigquery API is not enabled for this project.')
    ).toBeVisible();
    const enableLink = page.locator('.sidepanel-login-error a.link-class');
    await expect(enableLink).toBeVisible();
    await expect(enableLink).toHaveAttribute(
      'href',
      /console\.cloud\.google\.com\/apis\/library\/bigquery\.googleapis\.com/
    );

    await page.unroute('**/dataproc-plugin/checkApiEnabled*');
  });

  test('Hides Dataset Explorer tab when enable_bigquery_integration is disabled in settings', async ({
    page
  }) => {
    await page.route('**/dataproc-plugin/settings*', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          enable_bigquery_integration: false,
          enable_metastore_integration: false
        })
      });
    });

    await page.reload({ waitUntil: 'networkidle' });

    const tab = page.getByRole('tab', { name: 'Dataset Explorer - BigQuery' });
    await expect(tab).not.toBeVisible();

    await page.unroute('**/dataproc-plugin/settings*');
  });

  test('Can load more datasets when project has pagination', async ({ page }) => {
    await openDatasetExplorer(page);

    // Ensure pagination token is returned on initial expand and resolved on Load More
    let datasetCallCount = 0;
    await page.route('**/dataproc-plugin/bigQueryDataset?*', async route => {
      datasetCallCount++;
      if (datasetCallCount === 1) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            datasets: [
              { datasetReference: { datasetId: 'paginated_ds_1', description: 'First' } },
              { datasetReference: { datasetId: 'paginated_ds_2', description: 'Second' } }
            ],
            nextPageToken: 'mock_next_page_token'
          })
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            datasets: [
              { datasetReference: { datasetId: 'paginated_ds_3', description: 'Third' } }
            ]
          })
        });
      }
    });

    await expandFirstProject(page);

    await expect(page.locator('[role="treeitem"][title="paginated_ds_1"]')).toBeVisible();
    await expect(page.locator('[role="treeitem"][title="paginated_ds_2"]')).toBeVisible();

    const loadMoreNode = page.locator('.load-more-icon');
    await expect(loadMoreNode).toBeVisible();
    await loadMoreNode.click();

    await page
      .locator('.load-more-spinner-container')
      .waitFor({ state: 'hidden', timeout: 30000 })
      .catch(() => {});

    // Verify the newly loaded dataset from page 2 appears and Load More disappears
    await expect(page.locator('[role="treeitem"][title="paginated_ds_3"]')).toBeVisible();
    await expect(loadMoreNode).not.toBeVisible();

    await page.unroute('**/dataproc-plugin/bigQueryDataset?*');
  });

  test('Formats Dataset info and Table info metadata values accurately', async ({ page }) => {
    await openDatasetExplorer(page);
    await expandFirstProject(page);

    try {
      await page.route('**/dataproc-plugin/bigQueryDatasetInfo*', async route => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 'mock-project:formatted_dataset',
            creationTime: '1704067200000',
            defaultTableExpirationMs: 864000000,
            lastModifiedTime: '1704153600000',
            location: 'US',
            description: 'Formatted dataset metadata description',
            defaultCollation: 'und:ci',
            defaultRoundingMode: 'ROUND_HALF_EVEN',
            maxTimeTravelHours: 168,
            storageBillingModel: 'LOGICAL',
            isCaseInsensitive: true
          })
        });
      });

      await page.route('**/dataproc-plugin/bigQueryTableInfo*', async route => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 'mock-project:formatted_dataset.formatted_table',
            creationTime: '1704067200000',
            lastModifiedTime: '1704153600000',
            expirationTime: '1735689600000',
            location: 'US',
            defaultCollation: 'und:ci',
            defaultRoundingMode: 'ROUND_HALF_AWAY_FROM_ZERO',
            description: 'Formatted table metadata description',
            schema: {
              fields: [{ name: 'id', type: 'INTEGER', mode: 'REQUIRED' }]
            }
          })
        });
      });

      // Open dataset details and verify all formatted values
      const firstDataset = page.locator('div[role="treeitem"][aria-level="2"]').first();
      await firstDataset.click();
      await page.getByText('Loading dataset details').waitFor({ state: 'hidden' });
      await expect(page.getByText('Dataset info', { exact: true })).toBeVisible();

      const getDetailValue = (label: string) =>
        page
          .locator('table.db-table:visible tr.tr-row', {
            has: page.getByRole('cell', { name: label, exact: true })
          })
          .locator('td')
          .nth(1);

      await expect(getDetailValue('Dataset ID')).toHaveText('mock-project:formatted_dataset');
      await expect(getDetailValue('Created')).toContainText('2024');
      await expect(getDetailValue('Default table expiration')).toHaveText('10 days');
      await expect(getDetailValue('Last modified')).toContainText('2024');
      await expect(getDetailValue('Data location')).toHaveText('US');
      await expect(getDetailValue('Description')).toHaveText(
        'Formatted dataset metadata description'
      );
      await expect(getDetailValue('Default collation')).toHaveText('und:ci');
      await expect(getDetailValue('Default rounding mode')).toHaveText('ROUND_HALF_EVEN');
      await expect(getDetailValue('Time travel window')).toHaveText('7 days');
      await expect(getDetailValue('Storage billing model')).toHaveText('LOGICAL');
      await expect(getDetailValue('Case insensitive')).toHaveText('true');

      // Expand dataset, open first table, and verify formatted table metadata (including inherited Case insensitive)
      await firstDataset.locator('.caret-icon.down').click();
      await page.getByTestId('loader').first().waitFor({ state: 'detached' }).catch(() => {});
      const firstTable = page.locator('div[role="treeitem"][aria-level="3"]').first();
      await expect(firstTable).toBeVisible();
      await firstTable.click();
      await page.getByText('Loading table details').waitFor({ state: 'hidden' });
      await expect(page.getByText('Table info')).toBeVisible();

      await expect(getDetailValue('Table ID')).toHaveText(
        'mock-project:formatted_dataset.formatted_table'
      );
      await expect(getDetailValue('Table expiration')).toContainText('2025');
      await expect(getDetailValue('Data location')).toHaveText('US');
      await expect(getDetailValue('Default collation')).toHaveText('und:ci');
      await expect(getDetailValue('Default rounding mode')).toHaveText(
        'ROUND_HALF_AWAY_FROM_ZERO'
      );
      await expect(getDetailValue('Description')).toHaveText(
        'Formatted table metadata description'
      );
      await expect(getDetailValue('Case insensitive')).toHaveText('true');
    } finally {
      await page.unroute('**/dataproc-plugin/bigQueryDatasetInfo*');
      await page.unroute('**/dataproc-plugin/bigQueryTableInfo*');
    }
  });

  test('Filters user project datasets by BigQuery location and deduplicates entries', async ({
    page
  }) => {
    await openDatasetExplorer(page);

    try {
      await page.route('**/dataproc-plugin/checkApiEnabled*', async route => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ is_enabled: true })
        });
      });

      await page.route('**/dataproc-plugin/bigQueryProjectsList*', async route => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(['my-user-project'])
        });
      });

      await page.route('**/dataproc-plugin/bigQueryDataset?*', async route => {
        const url = new URL(route.request().url());
        const activeLocation = url.searchParams.get('location') || 'US';
        const nonMatchingLocation =
          activeLocation.toUpperCase() === 'EU' ? 'US' : 'EU';

        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            entries: [
              {
                entrySource: {
                  location: activeLocation,
                  resource: 'projects/my-user-project/datasets/matching_region_ds',
                  description: 'Dataset matching configured region'
                }
              },
              {
                entrySource: {
                  location: activeLocation.toLowerCase(),
                  resource: 'projects/my-user-project/datasets/matching_region_ds',
                  description: 'Duplicate entry that should be deduplicated'
                }
              },
              {
                entrySource: {
                  location: nonMatchingLocation,
                  resource: 'projects/my-user-project/datasets/other_region_ds',
                  description: 'Dataset in different region'
                }
              }
            ]
          })
        });
      });

      // Refresh to load mocked user project
      await page.locator('.dataset-explorer-refresh').first().click();
      const userProjectRow = page.locator('div[role="treeitem"][aria-level="1"]', {
        has: page.locator('[title="my-user-project"]')
      });
      await expect(userProjectRow).toBeVisible({ timeout: 15000 });

      await userProjectRow.locator('.caret-icon.down').click();

      const matchingDataset = page.locator('[role="treeitem"][title="matching_region_ds"]');
      await expect(matchingDataset).toBeVisible();
      await expect(matchingDataset).toHaveCount(1);
      await expect(
        page.locator('[role="treeitem"][title="other_region_ds"]')
      ).not.toBeVisible();
    } finally {
      await page.unroute('**/dataproc-plugin/checkApiEnabled*');
      await page.unroute('**/dataproc-plugin/bigQueryProjectsList*');
      await page.unroute('**/dataproc-plugin/bigQueryDataset?*');
    }
  });

  test('Aggregates multi-page table list when bigQueryTable returns nextPageToken', async ({
    page
  }) => {
    await openDatasetExplorer(page);
    await expandFirstProject(page);

    let tableCallCount = 0;
    try {
      await page.route('**/dataproc-plugin/bigQueryTable?*', async route => {
        const url = new URL(route.request().url());
        const datasetId = url.searchParams.get('dataset_id') || '';
        const pageToken = url.searchParams.get('pageToken') || '';
        tableCallCount++;

        if (!pageToken) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              tables: [
                {
                  tableReference: {
                    datasetId,
                    tableId: 'paginated_tbl_page1',
                    description: 'Page 1 table'
                  }
                }
              ],
              nextPageToken: 'tbl_page_2_token'
            })
          });
        } else {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              tables: [
                {
                  tableReference: {
                    datasetId,
                    tableId: 'paginated_tbl_page2',
                    description: 'Page 2 table'
                  }
                }
              ]
            })
          });
        }
      });

      const firstDatasetRow = page.locator('div[role="treeitem"][aria-level="2"]').first();
      await firstDatasetRow.locator('.caret-icon.down').click();
      await page.getByTestId('loader').first().waitFor({ state: 'detached' }).catch(() => {});

      await expect(
        page.locator('[role="treeitem"][title="paginated_tbl_page1"]')
      ).toBeVisible();
      await expect(
        page.locator('[role="treeitem"][title="paginated_tbl_page2"]')
      ).toBeVisible();
      expect(tableCallCount).toBe(2);
    } finally {
      await page.unroute('**/dataproc-plugin/bigQueryTable?*');
    }
  });

  test('Removes expand caret for empty datasets and schema-less tables in tree', async ({
    page
  }) => {
    await openDatasetExplorer(page);

    try {
      await page.route('**/dataproc-plugin/bigQueryDataset?*', async route => {
        const url = new URL(route.request().url());
        const location = url.searchParams.get('location') || 'US';
        const projectId = url.searchParams.get('project_id') || 'bigquery-public-data';

        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            datasets: [
              { datasetReference: { datasetId: 'empty_tables_ds', description: 'No tables' } },
              {
                datasetReference: {
                  datasetId: 'schemaless_table_ds',
                  description: 'Contains table without schema fields'
                }
              }
            ],
            entries: [
              {
                entrySource: {
                  location,
                  resource: `projects/${projectId}/datasets/empty_tables_ds`,
                  description: 'No tables'
                }
              },
              {
                entrySource: {
                  location,
                  resource: `projects/${projectId}/datasets/schemaless_table_ds`,
                  description: 'Contains table without schema fields'
                }
              }
            ]
          })
        });
      });

      await page.route('**/dataproc-plugin/bigQueryTable?*', async route => {
        const url = new URL(route.request().url());
        const datasetId = url.searchParams.get('dataset_id') || '';

        if (datasetId === 'empty_tables_ds') {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({})
          });
        } else {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              tables: [
                {
                  tableReference: {
                    datasetId,
                    tableId: 'no_schema_tbl',
                    description: 'Table without schema'
                  }
                }
              ]
            })
          });
        }
      });

      await page.route('**/dataproc-plugin/bigQueryTableInfo*', async route => {
        const url = new URL(route.request().url());
        const datasetId = url.searchParams.get('dataset_id') || 'schemaless_table_ds';
        const tableId = url.searchParams.get('table_id') || 'no_schema_tbl';

        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            id: `mock-project:${datasetId}.${tableId}`,
            tableReference: { datasetId, tableId }
          })
        });
      });

      await expandFirstProject(page);

      // 1. Expanding a dataset with 0 tables removes its caret and renders no tables
      const emptyDsRow = page.locator('div[role="treeitem"][aria-level="2"]', {
        has: page.locator('[title="empty_tables_ds"]')
      });
      await expect(emptyDsRow).toBeVisible();
      await emptyDsRow.locator('.caret-icon.down').click();
      await page.getByTestId('loader').first().waitFor({ state: 'detached' }).catch(() => {});
      await expect(emptyDsRow.locator('.caret-icon')).toHaveCount(0);
      await expect(page.locator('div[role="treeitem"][aria-level="3"]')).toHaveCount(0);

      // 2. Expanding a table without schema.fields removes its caret and renders no columns
      const schemalessDsRow = page.locator('div[role="treeitem"][aria-level="2"]', {
        has: page.locator('[title="schemaless_table_ds"]')
      });
      await schemalessDsRow.locator('.caret-icon.down').click();
      await page.getByTestId('loader').first().waitFor({ state: 'detached' }).catch(() => {});

      const noSchemaTblRow = page.locator('div[role="treeitem"][aria-level="3"]', {
        has: page.locator('[title="no_schema_tbl"]')
      });
      await expect(noSchemaTblRow).toBeVisible();
      await noSchemaTblRow.locator('.caret-icon.down').click();
      await page.getByTestId('loader').first().waitFor({ state: 'detached' }).catch(() => {});
      await expect(noSchemaTblRow.locator('.caret-icon')).toHaveCount(0);
      await expect(page.locator('div[role="treeitem"][aria-level="4"]')).toHaveCount(0);
    } finally {
      await page.unroute('**/dataproc-plugin/bigQueryDataset?*');
      await page.unroute('**/dataproc-plugin/bigQueryTable?*');
      await page.unroute('**/dataproc-plugin/bigQueryTableInfo*');
    }
  });

  test('Displays error notifications when BigQuery preview, dataset, or search API calls fail', async ({
    page
  }) => {
    await openDatasetExplorer(page);
    await expandFirstDataset(page);

    try {
      // 1. Preview API returning { error: ... } emits error notification and shows empty state
      await page.route('**/dataproc-plugin/bigQueryTableInfo*', async route => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 'mock-project:mock_dataset.err_table',
            location: 'US',
            schema: {
              fields: [{ name: 'col1', type: 'STRING', mode: 'NULLABLE' }]
            }
          })
        });
      });

      await page.route('**/dataproc-plugin/bigQueryPreview*', async route => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Simulated BigQuery preview error' })
        });
      });

      const firstTable = page.locator('div[role="treeitem"][aria-level="3"]').first();
      await firstTable.click();
      await page.getByText('Loading table details').waitFor({ state: 'hidden' });
      await page.getByText('Preview', { exact: true }).click();
      await page.getByText('Loading Preview Data').waitFor({ state: 'hidden' }).catch(() => {});

      await expect(
        page.getByText('Simulated BigQuery preview error').first()
      ).toBeVisible({ timeout: 10000 });
      await expect(page.getByText('No rows to display')).toBeVisible();

      // 2. Dataset fetch HTTP 500 emits error toast and clears loading spinner
      await page.route('**/dataproc-plugin/checkApiEnabled*', async route => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ is_enabled: true })
        });
      });
      await page.route('**/dataproc-plugin/bigQueryProjectsList*', async route => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(['error-test-project'])
        });
      });
      await page.route('**/dataproc-plugin/bigQueryDataset?*', async route => {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'Simulated dataset 500 error' })
        });
      });

      await page.locator('.dataset-explorer-refresh').first().click();
      const errProjectRow = page.locator('div[role="treeitem"][aria-level="1"]', {
        has: page.locator('[title="error-test-project"]')
      });
      await expect(errProjectRow).toBeVisible({ timeout: 15000 });
      await errProjectRow.locator('.caret-icon.down').click();

      await expect(
        page.getByText(/Failed to fetch datasets/i).first()
      ).toBeVisible({ timeout: 10000 });

      // 3. Search API HTTP 500 emits error toast
      await page.route('**/dataproc-plugin/bigQuerySearch*', async route => {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'Simulated search 500 error' })
        });
      });

      const searchInput = page.getByPlaceholder('Enter your keyword to search').first();
      await searchInput.click();
      await searchInput.fill('trigger_search_error');

      await expect(
        page.getByText(/Error in calling BigQ/i).first()
      ).toBeVisible({ timeout: 15000 });
    } finally {
      await page.unroute('**/dataproc-plugin/bigQueryTableInfo*');
      await page.unroute('**/dataproc-plugin/bigQueryPreview*');
      await page.unroute('**/dataproc-plugin/checkApiEnabled*');
      await page.unroute('**/dataproc-plugin/bigQueryProjectsList*');
      await page.unroute('**/dataproc-plugin/bigQueryDataset?*');
      await page.unroute('**/dataproc-plugin/bigQuerySearch*');
    }
  });

  test('Displays sidepanel config error and login error views when credentials fail', async ({
    page
  }) => {
    const isEnabled = await isBigQueryIntegrationEnabled(page);
    test.skip(!isEnabled, 'BigQuery integration is disabled in settings');

    let mockCredentials: { config_error: number; login_error: number } = {
      config_error: 1,
      login_error: 0
    };

    try {
      await page.route('**/dataproc-plugin/checkApiEnabled*', async route => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ is_enabled: false })
        });
      });

      await page.route('**/dataproc-plugin/credentials*', async route => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(mockCredentials)
        });
      });

      // 1. config_error === 1 renders Configure Settings prompt and opens Config Setup on click
      await page.reload({ waitUntil: 'networkidle' });
      const bqTab = page.getByRole('tab', { name: 'Dataset Explorer - BigQuery' });
      await expect(bqTab).toBeVisible();
      await bqTab.click();
      await page
        .getByText('Loading datasets')
        .first()
        .waitFor({ state: 'hidden', timeout: 30000 })
        .catch(() => {});

      const sidepanel = page.locator('.dpms-Wrapper:visible').first();
      await expect(
        sidepanel.getByText('Please configure gcloud with account, project-id and region')
      ).toBeVisible({ timeout: 15000 });
      await expect(
        sidepanel.getByPlaceholder('Enter your keyword to search')
      ).not.toBeVisible();

      const configBtn = sidepanel.getByRole('button', {
        name: 'Configure Settings',
        exact: true
      });
      await expect(configBtn).toBeVisible();
      await configBtn.click();
      const configSetupTab = page
        .locator('.lm-TabBar-tab, .p-TabBar-tab', { hasText: 'Config Setup' })
        .first();
      await expect(configSetupTab).toBeVisible({ timeout: 15000 });
      await configSetupTab
        .locator('.lm-TabBar-tabCloseIcon, .p-TabBar-tabCloseIcon')
        .click();

      // 2. login_error === 1 renders sidepanel Google Sign-In prompt
      mockCredentials = { config_error: 0, login_error: 1 };
      await page.reload({ waitUntil: 'networkidle' });
      await expect(bqTab).toBeVisible();
      await bqTab.click();
      await page
        .getByText('Loading datasets')
        .first()
        .waitFor({ state: 'hidden', timeout: 30000 })
        .catch(() => {});

      await expect(sidepanel.getByText('Please login to continue')).toBeVisible({
        timeout: 15000
      });
      await expect(
        sidepanel.locator('.sidepanel-signin-google-icon[role="button"]')
      ).toBeVisible();
      await expect(
        sidepanel.getByPlaceholder('Enter your keyword to search')
      ).not.toBeVisible();
    } finally {
      await page.unroute('**/dataproc-plugin/checkApiEnabled*');
      await page.unroute('**/dataproc-plugin/credentials*');
    }
  });

  test('Renders Dataset Explorer and Table details properly in Dark and Light themes', async ({
    page
  }) => {
    try {
      await openDatasetExplorer(page);
      await expandFirstDataset(page);

      const firstTable = page.locator('div[role="treeitem"][aria-level="3"]').first();
      await firstTable.click();
      await page.getByText('Loading table details').waitFor({ state: 'hidden' });
      await expect(page.getByText('Table info')).toBeVisible();

      // Switch to JupyterLab Dark theme and verify sidepanel & table tabs
      await switchTheme(page, 'JupyterLab Dark');
      await expect(
        page.getByPlaceholder('Enter your keyword to search').first()
      ).toBeVisible();
      await expect(page.locator('.dataset-explorer-refresh').first()).toBeVisible();
      await expect(page.getByText('Table info')).toBeVisible();

      await page.getByText('Schema', { exact: true }).click();
      await expect(
        page.locator('table.big-query-schema-table, .no-data-style').first()
      ).toBeVisible();

      // Restore JupyterLab Light theme and verify rendering
      await switchTheme(page, 'JupyterLab Light');
      await expect(
        page.getByPlaceholder('Enter your keyword to search').first()
      ).toBeVisible();
      await page.getByText('Details', { exact: true }).click();
      await expect(page.getByText('Table info')).toBeVisible();
    } finally {
      await page.keyboard.press('Escape').catch(() => {});
      const currentTheme = await page
        .locator('body')
        .getAttribute('data-jp-theme-name');
      if (currentTheme && currentTheme !== 'JupyterLab Light') {
        await switchTheme(page, 'JupyterLab Light').catch(() => {});
      }
    }
  });
});