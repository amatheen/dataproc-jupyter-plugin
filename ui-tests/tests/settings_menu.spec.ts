/**
 * @license
 * Copyright 2023 Google LLC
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

const RUNTIME_PROFILE_HEADERS = [
  'Name',
  'Display name',
  'Region',
  'Runtime version',
  'Tier',
  'Engine',
  'Last used',
  'Creator',
  'Description',
  'Actions'
];

/**
 * Opens Settings -> Google Cloud Settings from the top menu bar and waits for
 * the Config Setup page to finish loading.
 */
async function openGoogleCloudSettings(page: Page): Promise<void> {
  const configTabs = page.locator('.lm-TabBar-tab, .p-TabBar-tab', {
    hasText: 'Config Setup'
  });
  const previousTabCount = await configTabs.count();

  await page
    .getByLabel('main menu', { exact: true })
    .getByText('Settings', { exact: true })
    .click();

  const settingsMenu = page.getByRole('menu').first();
  await expect(settingsMenu).toBeVisible();

  const cloudSettingsItem = settingsMenu
    .getByText('Google Cloud Settings', { exact: true })
    .first();
  await expect(cloudSettingsItem).toBeVisible();
  await cloudSettingsItem.click();

  await expect(configTabs).toHaveCount(previousTabCount + 1);
  await waitForCommonSettingsLoaded(page);
}

/**
 * Waits for the Common settings form to finish loading user info and config.
 */
async function waitForCommonSettingsLoaded(page: Page): Promise<void> {
  await page
    .locator('.spin-loader-main:visible', { hasText: 'Loading Config Setup' })
    .waitFor({ state: 'hidden', timeout: 30000 });
  await expect(
    page.locator('.project-header:visible', {
      hasText: 'Google Cloud Project Settings'
    })
  ).toBeVisible({ timeout: 30000 });
}

/**
 * Switches to the Spark sidebar tab inside SettingsLayout and waits for the
 * Runtime Profiles table or empty state to render. Returns false if the legacy
 * ConfigSelection view (without sidebar tabs) is active.
 */
async function switchToSparkTab(page: Page): Promise<boolean> {
  const sparkTab = page
    .locator('.settings-tab:visible')
    .filter({ hasText: 'Spark' })
    .first();
  if (!(await sparkTab.isVisible())) {
    return false;
  }
  await sparkTab.click();
  await expect(sparkTab).toHaveClass(/active/);
  await expect(
    page.locator('.settings-header-title:visible', {
      hasText: 'Runtime Profiles'
    })
  ).toBeVisible({ timeout: 15000 });
  await page
    .locator('.loading-spinner-container:visible')
    .waitFor({ state: 'hidden', timeout: 30000 });
  await expect(
    page
      .locator('.runtime-profile-table:visible, .no-profiles-message:visible')
      .first()
  ).toBeVisible({ timeout: 30000 });
  return true;
}

/**
 * Selects a project option from the Project ID autocomplete dropdown without saving.
 */
async function selectProjectOption(
  page: Page,
  projectCombobox: Locator,
  preferredProject: string
): Promise<string> {
  if (preferredProject === 'dataproc-kokoro-tests') {
    await projectCombobox.fill('kokoro');
    const kokoroOption = page.getByRole('option', {
      name: 'dataproc-kokoro-tests',
      exact: true
    });
    await expect(kokoroOption).toBeVisible({ timeout: 15000 });
    await kokoroOption.click();
    return 'dataproc-kokoro-tests';
  }

  if ((await projectCombobox.getAttribute('aria-expanded')) !== 'true') {
    await projectCombobox.click();
  }
  const options = page.getByRole('option');
  await expect(options.first()).toBeVisible({ timeout: 15000 });

  const preferredOption = page.getByRole('option', {
    name: preferredProject,
    exact: true
  });
  if (await preferredOption.isVisible()) {
    await preferredOption.click();
    return preferredProject;
  }

  const chosen = (await options.first().innerText()).trim();
  await options.first().click();
  return chosen;
}

/**
 * Closes a main-area tab by label and dismisses any Discard confirmation dialog.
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
 * Closes all open main-area tabs matching the given label.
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

test.describe('Settings Menu', () => {
  test.beforeEach(async () => {
    test.setTimeout(TEST_TIMEOUT);
  });

  test('Can find settings menu and verify Config Setup page layout', async ({
    page
  }) => {
    try {
      await openGoogleCloudSettings(page);

      // Verify Config Setup tab and icon are visible in the main area
      const configTab = page
        .locator('.lm-TabBar-tab, .p-TabBar-tab', { hasText: 'Config Setup' })
        .first();
      await expect(configTab).toBeVisible();
      await expect(
        configTab.locator('.lm-TabBar-tabIcon svg, .p-TabBar-tabIcon svg')
      ).toBeVisible();

      // Verify header icon, section title, form fields, Save button, and user info card
      await expect(
        page.locator('.settings-overlay:visible svg').first()
      ).toBeVisible();
      await expect(page.locator('.settings-text:visible')).toHaveText(
        'Settings'
      );
      await expect(
        page.getByText('Google Cloud Project Settings')
      ).toBeVisible();

      const projectCombobox = page.getByRole('combobox', {
        name: 'Project ID*',
        exact: true
      });
      const regionCombobox = page.getByRole('combobox', {
        name: 'Region*',
        exact: true
      });
      const saveButton = page.getByRole('button', {
        name: 'Save',
        exact: true
      });

      await expect(projectCombobox).toBeVisible();
      await expect(regionCombobox).toBeVisible();
      await expect(saveButton).toBeVisible();
      await expect(page.locator('.user-info-card:visible')).toBeVisible();

      const projectValue = (await projectCombobox.inputValue()).trim();
      const regionValue = (await regionCombobox.inputValue()).trim();
      if (projectValue.length > 0 && regionValue.length > 0) {
        await expect(saveButton).toBeEnabled();
      }

      // Close Config Setup tab and verify it is removed
      await closeMainAreaTab(page, 'Config Setup');
      await expect(
        page.locator('.lm-TabBar-tab, .p-TabBar-tab', {
          hasText: 'Config Setup'
        })
      ).toHaveCount(0);
    } finally {
      await closeAllMainAreaTabs(page, 'Config Setup');
    }
  });

  test('Can change project', async ({ page }) => {
    try {
      await openGoogleCloudSettings(page);

      const projectContainer = page.locator('.project-overlay:visible').first();
      const projectCombobox = page.getByRole('combobox', {
        name: 'Project ID*',
        exact: true
      });
      const saveButton = page.getByRole('button', {
        name: 'Save',
        exact: true
      });

      if (await projectCombobox.isDisabled()) {
        await expect(
          projectContainer.locator('.info-icon-container')
        ).toHaveAttribute('title', 'Project Id is set at Jupyter Lab startup');
        test.skip(true, 'Project ID is locked at JupyterLab startup');
      }

      const originalProject = (await projectCombobox.inputValue()).trim();

      // Assert clearing the Project ID disables the Save button.
      await projectCombobox.click();
      await projectContainer.getByRole('button', { name: 'Clear' }).click();
      await expect(projectCombobox).toHaveValue('');
      await expect(saveButton).toBeDisabled();

      // Assert that we can save the project after selecting a project again.
      const selectedProject = await selectProjectOption(
        page,
        projectCombobox,
        originalProject
      );
      await expect(projectCombobox).toHaveValue(selectedProject);
      await expect(saveButton).toBeEnabled();

      // Do not actually save. Due to tests running in parallel, changing the project
      // can cause other tests to fail as their access tokens get revoked from
      // underneath them.
    } finally {
      await closeAllMainAreaTabs(page, 'Config Setup');
    }
  });

  test('Can search Project ID with non-matching value and keep Save disabled', async ({
    page
  }) => {
    try {
      await openGoogleCloudSettings(page);

      const projectContainer = page.locator('.project-overlay:visible').first();
      const projectCombobox = page.getByRole('combobox', {
        name: 'Project ID*',
        exact: true
      });
      const saveButton = page.getByRole('button', {
        name: 'Save',
        exact: true
      });

      test.skip(
        await projectCombobox.isDisabled(),
        'Project ID is locked at JupyterLab startup'
      );

      await projectCombobox.click();
      await projectContainer.getByRole('button', { name: 'Clear' }).click();
      await projectCombobox.fill('zzznonexistentproj99999');

      await expect(page.locator('.MuiAutocomplete-noOptions')).toHaveText(
        'No options',
        { timeout: 15000 }
      );
      await expect(page.getByRole('option')).toHaveCount(0);
      await expect(saveButton).toBeDisabled();
    } finally {
      await closeAllMainAreaTabs(page, 'Config Setup');
    }
  });

  test('Can clear, filter, and re-select Region without saving', async ({
    page
  }) => {
    try {
      await openGoogleCloudSettings(page);

      const regionContainer = page.locator('.region-overlay:visible').first();
      const regionCombobox = page.getByRole('combobox', {
        name: 'Region*',
        exact: true
      });
      const saveButton = page.getByRole('button', {
        name: 'Save',
        exact: true
      });

      const originalRegion = (await regionCombobox.inputValue()).trim();
      expect(originalRegion.length).toBeGreaterThan(0);

      // Clearing Region disables the Save button
      await regionCombobox.hover();
      await regionCombobox.click();
      await regionContainer.getByRole('button', { name: 'Clear' }).click();
      await expect(regionCombobox).toHaveValue('');
      await expect(saveButton).toBeDisabled();

      if ((await regionCombobox.getAttribute('aria-expanded')) !== 'true') {
        await regionCombobox.click();
        await regionContainer.getByRole('button', { name: 'Open' }).click();
      }
      await expect(page.getByRole('option').first()).toBeVisible({
        timeout: 30000
      });

      // Filter regions by prefix and re-select the original region
      const regionPrefix = originalRegion.split('-')[0];
      await regionCombobox.fill(regionPrefix);
      const targetOption = page.getByRole('option', {
        name: originalRegion,
        exact: true
      });
      await expect(targetOption).toBeVisible({ timeout: 10000 });
      await targetOption.click();

      await expect(regionCombobox).toHaveValue(originalRegion);
      await expect(saveButton).toBeEnabled();
      // Do not click Save to avoid modifying shared settings during parallel runs.
    } finally {
      await closeAllMainAreaTabs(page, 'Config Setup');
    }
  });

  test('Requires both Project ID and Region to enable Save button', async ({
    page
  }) => {
    try {
      await openGoogleCloudSettings(page);

      const projectContainer = page.locator('.project-overlay:visible').first();
      const regionContainer = page.locator('.region-overlay:visible').first();
      const projectCombobox = page.getByRole('combobox', {
        name: 'Project ID*',
        exact: true
      });
      const regionCombobox = page.getByRole('combobox', {
        name: 'Region*',
        exact: true
      });
      const saveButton = page.getByRole('button', {
        name: 'Save',
        exact: true
      });

      test.skip(
        await projectCombobox.isDisabled(),
        'Project ID is locked at JupyterLab startup'
      );

      const originalProject = (await projectCombobox.inputValue()).trim();
      const originalRegion = (await regionCombobox.inputValue()).trim();

      // Clear Region first so its options remain available while re-selecting it.
      await regionCombobox.hover();
      await regionCombobox.click();
      await regionContainer.getByRole('button', { name: 'Clear' }).click();
      
      await expect(saveButton).toBeDisabled();

      // Restoring Region re-enables Save while the original project is selected.
      if ((await regionCombobox.getAttribute('aria-expanded')) !== 'true') {
        await regionCombobox.click();
        await regionContainer.getByRole('button', { name: 'Open' }).click();
      }
      const options = page.getByRole('option');
      await expect(options.first()).toBeVisible({ timeout: 30000 });
      const originalRegionOption = page.getByRole('option', {
        name: originalRegion,
        exact: true
      });
      if (await originalRegionOption.isVisible()) {
        await originalRegionOption.click();
      } else {
        await options.first().click();
      }
      const restoredRegion = (await regionCombobox.inputValue()).trim();
      expect(restoredRegion.length).toBeGreaterThan(0);
      await expect(saveButton).toBeEnabled();

      // Clearing Project ID disables Save; restoring it re-enables Save.
      await projectCombobox.click();
      await projectContainer.getByRole('button', { name: 'Clear' }).click();
      await expect(saveButton).toBeDisabled();
      await selectProjectOption(page, projectCombobox, originalProject);
      await expect(regionCombobox).toHaveValue(restoredRegion);
      await expect(saveButton).toBeEnabled();
      // Do not click Save to avoid modifying shared settings during parallel runs.
    } finally {
      await closeAllMainAreaTabs(page, 'Config Setup');
    }
  });

  test('Can view grouped BigQuery Region options and select a region without saving', async ({
    page
  }) => {
    try {
      await openGoogleCloudSettings(page);

      const bqHeader = page.locator('.bigquery-region-header:visible');
      const isBqVisible = await bqHeader
        .waitFor({ state: 'visible', timeout: 5000 })
        .then(() => true)
        .catch(() => false);
      test.skip(!isBqVisible, 'BigQuery integration is disabled in settings');

      await expect(bqHeader).toContainText('BigQuery Settings');

      const bqCombobox = page.getByRole('combobox', {
        name: 'BigQuery Region*',
        exact: true
      });
      await expect(bqCombobox).toBeVisible();
      const currentBqRegion = (await bqCombobox.inputValue()).trim();

      // Open dropdown and wait for grouped regions to populate
      await bqCombobox.click();
      await expect(
        page.getByRole('option', { name: 'US', exact: true })
      ).toBeVisible({ timeout: 15000 });
      await expect(
        page.getByRole('option', { name: 'EU', exact: true })
      ).toBeVisible();

      // Verify category group labels (Multi Regions, Omni Locations, Regions)
      for (const groupName of ['Multi Regions', 'Omni Locations', 'Regions']) {
        const groupLabel = page.locator('.MuiAutocomplete-groupLabel', {
          hasText: new RegExp(`^${groupName}$`)
        });
        await groupLabel.scrollIntoViewIfNeeded();
        await expect(groupLabel).toBeVisible();
      }

      // Select an alternate multi-region without saving
      const targetRegion = currentBqRegion === 'US' ? 'EU' : 'US';
      const targetOption = page.getByRole('option', {
        name: targetRegion,
        exact: true
      });
      await targetOption.scrollIntoViewIfNeeded();
      await targetOption.click();
      await expect(bqCombobox).toHaveValue(targetRegion);
      await expect(
        page.getByRole('button', { name: 'Save', exact: true })
      ).toBeEnabled();
    } finally {
      await closeAllMainAreaTabs(page, 'Config Setup');
    }
  });

  test('Can verify user info card and external footer links', async ({
    page
  }) => {
    try {
      await openGoogleCloudSettings(page);

      const userCard = page.locator('.user-info-card:visible');
      await expect(userCard).toBeVisible();

      const emailLocator = userCard.locator('.user-email');
      await expect(emailLocator).toBeAttached();
      const emailText = (await emailLocator.innerText()).trim();
      if (emailText.length > 0) {
        await expect(emailLocator).toBeVisible();
        expect(emailText).toContain('@');
      }

      const avatarImg = userCard.locator('img.user-image');
      if ((await avatarImg.count()) > 0) {
        await expect(avatarImg).toBeVisible();
      }

      // Verify Privacy Policy, Terms of Service, Licenses, Provide Feedback, and Version links
      const privacyLink = userCard.getByRole('link', {
        name: 'Privacy Policy',
        exact: true
      });
      await expect(privacyLink).toBeVisible();
      await expect(privacyLink).toHaveAttribute(
        'href',
        'https://policies.google.com/privacy?hl=en'
      );
      await expect(privacyLink).toHaveAttribute('target', '_blank');

      const termsLink = userCard.getByRole('link', {
        name: 'Terms of Service',
        exact: true
      });
      await expect(termsLink).toBeVisible();
      await expect(termsLink).toHaveAttribute(
        'href',
        'https://policies.google.com/terms?hl=en'
      );
      await expect(termsLink).toHaveAttribute('target', '_blank');

      const licensesLink = userCard.getByRole('link', {
        name: 'Licenses',
        exact: true
      });
      await expect(licensesLink).toBeVisible();
      await expect(licensesLink).toHaveAttribute('href', '#');

      const feedbackLink = userCard.getByRole('link', {
        name: 'Provide Feedback',
        exact: true
      });
      await expect(feedbackLink).toBeVisible();
      await expect(feedbackLink).toHaveAttribute(
        'href',
        'https://forms.gle/wnEnH3fL4JRjPwbr7'
      );
      await expect(feedbackLink).toHaveAttribute('target', '_blank');

      const versionLink = userCard.getByRole('link', {
        name: /^Version \d+\.\d+/
      });
      await expect(versionLink).toBeVisible();
      await expect(versionLink).toHaveAttribute(
        'href',
        'https://github.com/GoogleCloudDataproc/dataproc-jupyter-plugin'
      );
      await expect(versionLink).toHaveAttribute('target', '_blank');
    } finally {
      await closeAllMainAreaTabs(page, 'Config Setup');
    }
  });

  test('Can open third-party Licenses popup window from Settings', async ({
    page
  }) => {
    let licensePopup: Page | undefined;
    try {
      await openGoogleCloudSettings(page);

      const licensesLink = page
        .locator('.user-info-card:visible')
        .getByRole('link', { name: 'Licenses', exact: true });
      await expect(licensesLink).toBeVisible();

      const popupPromise = page.waitForEvent('popup');
      await licensesLink.click();
      licensePopup = await popupPromise;

      const preBlock = licensePopup.locator('pre');
      await expect(preBlock).toBeVisible({ timeout: 10000 });
      const content = (await preBlock.textContent()) ?? '';
      expect(content.trim().length).toBeGreaterThan(0);
    } finally {
      if (licensePopup) {
        await licensePopup.close().catch(() => {});
      }
      await closeAllMainAreaTabs(page, 'Config Setup');
    }
  });

  test('Renders SettingsLayout and switches between Common and Spark sidebar tabs', async ({
    page
  }) => {
    try {
      await openGoogleCloudSettings(page);

      const sidebar = page.locator('.settings-sidebar:visible');
      await expect(sidebar).toBeVisible();
      await expect(sidebar.locator('.settings-sidebar-header')).toHaveText(
        'Google Cloud Settings'
      );

      // Verify the 'Common' and 'Spark' sidebar tabs are visible, with 'Common' active by default
      const commonTab = sidebar
        .locator('.settings-tab')
        .filter({ hasText: 'Common' });
      const sparkTab = sidebar
        .locator('.settings-tab')
        .filter({ hasText: 'Spark' });
      await expect(commonTab).toBeVisible();
      await expect(sparkTab).toBeVisible();
      await expect(commonTab).toHaveClass(/active/);
      await expect(sparkTab).not.toHaveClass(/active/);

      // Switch to Spark tab
      await sparkTab.click();
      await expect(sparkTab).toHaveClass(/active/);
      await expect(commonTab).not.toHaveClass(/active/);
      await expect(
        page.locator('.settings-header-title:visible', {
          hasText: 'Runtime Profiles'
        })
      ).toBeVisible();
      await expect(
        page.locator('.project-header:visible', {
          hasText: 'Google Cloud Project Settings'
        })
      ).toHaveCount(0);

      // Switch back to Common tab
      await commonTab.click();
      await expect(commonTab).toHaveClass(/active/);
      await expect(sparkTab).not.toHaveClass(/active/);
      await waitForCommonSettingsLoaded(page);
    } finally {
      await closeAllMainAreaTabs(page, 'Config Setup');
    }
  });

  test('Can verify Spark Runtime Profiles table headers, Refresh, actions menu, and pagination', async ({
    page
  }) => {
    try {
      await openGoogleCloudSettings(page);
      const hasSparkTab = await switchToSparkTab(page);
      test.skip(!hasSparkTab, 'SettingsLayout Spark tab is not enabled');

      const createBtn = page.getByRole('button', {
        name: 'Create runtime profile'
      });
      const refreshBtn = page.getByRole('button', {
        name: 'Refresh',
        exact: true
      });
      await expect(createBtn).toBeVisible();
      await expect(refreshBtn).toBeVisible();

      const table = page.locator('.runtime-profile-table:visible');
      if (await table.isVisible()) {
        // Verify all 10 column headers
        for (const header of RUNTIME_PROFILE_HEADERS) {
          await expect(
            table.getByRole('columnheader', { name: header, exact: true })
          ).toBeVisible();
        }

        const rows = table.locator('tbody tr');
        expect(await rows.count()).toBeGreaterThan(0);

        // Open and close the Actions dropdown on the first row without deleting
        const firstRow = rows.first();
        const actionsToggle = firstRow.locator('[aria-label^="Actions for "]');
        await expect(actionsToggle).toBeVisible();
        await actionsToggle.click();
        await expect(actionsToggle).toHaveAttribute('aria-expanded', 'true');
        await expect(
          firstRow
            .locator('.dropdown-content.show')
            .getByRole('menuitem', { name: 'Delete', exact: true })
        ).toBeVisible();

        // Click outside dropdown to dismiss it
        await page.locator('.settings-sidebar-header:visible').click();
        await expect(actionsToggle).toHaveAttribute('aria-expanded', 'false');
        await expect(firstRow.locator('.dropdown-content.show')).toHaveCount(0);

        // Verify footer count text and pagination controls
        const footer = page.locator('.table-footer:visible');
        await expect(footer).toContainText(/Showing \d+ . \d+ profiles/);
        const prevBtn = footer
          .locator('.pagination-btn', { hasText: '<' })
          .first();
        const nextBtn = footer
          .locator('.pagination-btn', { hasText: '>' })
          .first();
        await expect(prevBtn).toHaveClass(/disabled/);

        const isNextDisabled = await nextBtn.evaluate(el =>
          el.classList.contains('disabled')
        );
        if (!isNextDisabled) {
          await nextBtn.click();
          await page
            .locator('.loading-spinner-container:visible')
            .waitFor({ state: 'hidden', timeout: 30000 });
          await expect(prevBtn).not.toHaveClass(/disabled/);
          await prevBtn.click();
          await page
            .locator('.loading-spinner-container:visible')
            .waitFor({ state: 'hidden', timeout: 30000 });
          await expect(prevBtn).toHaveClass(/disabled/);
        }
      } else {
        await expect(page.locator('.no-profiles-message:visible')).toHaveText(
          'No rows to display'
        );
      }

      // Click Refresh and verify table or empty state reloads cleanly
      await refreshBtn.click();
      await page
        .locator('.loading-spinner-container:visible')
        .waitFor({ state: 'hidden', timeout: 30000 });
      await expect(
        page
          .locator(
            '.runtime-profile-table:visible, .no-profiles-message:visible'
          )
          .first()
      ).toBeVisible({ timeout: 30000 });
    } finally {
      await closeAllMainAreaTabs(page, 'Config Setup');
    }
  });

  test('Can open Runtime Profile details from Spark tab and navigate back', async ({
    page
  }) => {
    try {
      await openGoogleCloudSettings(page);
      const hasSparkTab = await switchToSparkTab(page);
      test.skip(!hasSparkTab, 'SettingsLayout Spark tab is not enabled');

      const table = page.locator('.runtime-profile-table:visible');
      if (await table.isVisible()) {
        await table.locator('.profile-name-button-link').first().click();

        await expect(
          page.locator('.runtime-profile-details-header-title:visible')
        ).toHaveText('Resource details');
        await expect(
          page.getByRole('button', { name: 'Edit', exact: true })
        ).toBeVisible();
        await expect(
          page.getByRole('button', { name: 'Delete', exact: true })
        ).toBeVisible();

        const backBtn = page.getByRole('button', { name: 'Back', exact: true });
        await expect(backBtn).toBeVisible();
        await backBtn.click();

        await expect(table).toBeVisible();
        await expect(
          page.locator('.runtime-profile-details-header-title:visible')
        ).toHaveCount(0);
      } else {
        await expect(page.locator('.no-profiles-message:visible')).toHaveText(
          'No rows to display'
        );
      }
    } finally {
      await closeAllMainAreaTabs(page, 'Config Setup');
    }
  });

  test('Can open Create Runtime Profile tab from Spark settings', async ({
    page
  }) => {
    try {
      await openGoogleCloudSettings(page);
      const hasSparkTab = await switchToSparkTab(page);
      test.skip(!hasSparkTab, 'SettingsLayout Spark tab is not enabled');

      await page
        .getByRole('button', { name: 'Create runtime profile' })
        .click();

      const createTab = page
        .locator('.lm-TabBar-tab, .p-TabBar-tab', {
          hasText: 'Create a runtime profile'
        })
        .first();
      await expect(createTab).toBeVisible();
      await expect(
        page.locator('.cluster-details-title:visible', {
          hasText: 'Create a runtime profile'
        })
      ).toBeVisible({ timeout: 30000 });

      await closeMainAreaTab(page, 'Create a runtime profile');
      await expect(
        page.locator('.lm-TabBar-tab, .p-TabBar-tab', {
          hasText: 'Create a runtime profile'
        })
      ).toHaveCount(0);
    } finally {
      await closeAllMainAreaTabs(page, 'Create a runtime profile');
      await closeAllMainAreaTabs(page, 'Config Setup');
    }
  });

  test('Resets unsaved Common edits when switching to Spark tab and back', async ({
    page
  }) => {
    try {
      await openGoogleCloudSettings(page);

      const sparkTab = page
        .locator('.settings-tab:visible')
        .filter({ hasText: 'Spark' })
        .first();
      const commonTab = page
        .locator('.settings-tab:visible')
        .filter({ hasText: 'Common' })
        .first();
      test.skip(
        !(await sparkTab.isVisible()),
        'SettingsLayout tabs are not enabled'
      );

      const projectContainer = page.locator('.project-overlay:visible').first();
      const projectCombobox = page.getByRole('combobox', {
        name: 'Project ID*',
        exact: true
      });
      const saveButton = page.getByRole('button', {
        name: 'Save',
        exact: true
      });
      test.skip(
        await projectCombobox.isDisabled(),
        'Project ID is locked at JupyterLab startup'
      );

      const originalProject = (await projectCombobox.inputValue()).trim();

      // Clear Project ID without saving
      await projectCombobox.click();
      await projectContainer.getByRole('button', { name: 'Clear' }).click();
      await expect(projectCombobox).toHaveValue('');
      await expect(saveButton).toBeDisabled();

      // Switch to Spark tab, then back to Common tab
      await sparkTab.click();
      await expect(
        page.locator('.settings-header-title:visible', {
          hasText: 'Runtime Profiles'
        })
      ).toBeVisible();

      await commonTab.click();
      await waitForCommonSettingsLoaded(page);

      // Saved Project ID is restored on re-entering Common tab
      await expect(projectCombobox).toHaveValue(originalProject);
      await expect(saveButton).toBeEnabled();
    } finally {
      await closeAllMainAreaTabs(page, 'Config Setup');
    }
  });

  test('Can verify Google Cloud Settings renders properly in Dark and Light themes', async ({
    page
  }) => {
    try {
      await openGoogleCloudSettings(page);

      // Switch to JupyterLab Dark theme and verify Common view
      await switchTheme(page, 'JupyterLab Dark');
      await expect(
        page.getByText('Google Cloud Project Settings')
      ).toBeVisible();
      await expect(
        page.getByRole('combobox', { name: 'Project ID*', exact: true })
      ).toBeVisible();
      await expect(
        page.getByRole('combobox', { name: 'Region*', exact: true })
      ).toBeVisible();
      await expect(
        page.getByRole('button', { name: 'Save', exact: true })
      ).toBeVisible();
      await expect(page.locator('.user-info-card:visible')).toBeVisible();

      // Verify Spark tab in Dark theme if SettingsLayout is active
      if (await switchToSparkTab(page)) {
        await expect(
          page.getByRole('button', { name: 'Create runtime profile' })
        ).toBeVisible();
      }

      // Restore JupyterLab Light theme
      await switchTheme(page, 'JupyterLab Light');
      await expect(
        page.locator('.settings-wrapper:visible').first()
      ).toBeVisible();
    } finally {
      await page.keyboard.press('Escape').catch(() => {});
      const currentTheme = await page
        .locator('body')
        .getAttribute('data-jp-theme-name');
      if (currentTheme && currentTheme !== 'JupyterLab Light') {
        await switchTheme(page, 'JupyterLab Light').catch(() => {});
      }
      await closeAllMainAreaTabs(page, 'Config Setup');
    }
  });
});
