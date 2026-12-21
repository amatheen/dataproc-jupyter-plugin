/**
 * @license
 * Copyright 2026 Google LLC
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

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('../handler/handler', () => ({
  requestAPI: jest.fn().mockResolvedValue({
    dataproc_url: 'https://dataproc.googleapis.com/',
    compute_url: 'https://compute.googleapis.com/compute',
    storage_url: 'https://storage.googleapis.com/'
  })
}));

jest.mock('../utils/utils', () => ({
  ...jest.requireActual('../utils/utils'),
  authApi: jest.fn().mockResolvedValue({
    project_id: 'my-project',
    region_id: 'us-central1',
    access_token: 'token'
  })
}));

import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { CreateBucketDrawer } from './runtimeProfileEditDrawers';
import { IRuntimeProfileService } from './runtimeProfileInterface';

const setInputValue = (input: HTMLInputElement, value: string) => {
  const setter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value'
  )?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
};

const query = <T extends Element>(selector: string): T =>
  document.body.querySelector(selector) as T;

const footerButton = (label: string): HTMLButtonElement =>
  Array.from(document.body.querySelectorAll('.edit-drawer-footer button')).find(
    b => b.textContent?.trim() === label
  ) as HTMLButtonElement;

const continueButton = (step: number): HTMLButtonElement =>
  query<HTMLButtonElement>(`[data-testid="create-bucket-continue-${step}"]`);

describe('CreateBucketDrawer', () => {
  let container: HTMLDivElement;
  let root: Root;
  let service: IRuntimeProfileService;
  let onCreated: jest.Mock;
  let onClose: jest.Mock;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    onCreated = jest.fn();
    onClose = jest.fn();
    service = {
      getRegions: jest.fn().mockResolvedValue([
        { name: 'us-central1', displayName: 'us-central1 (Iowa)' },
        { name: 'us-east1', displayName: 'us-east1 (South Carolina)' }
      ]),
      createStorageBucket: jest
        .fn()
        .mockImplementation(async (name: string) => name)
    } as unknown as IRuntimeProfileService;
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
    jest.clearAllMocks();
  });

  const renderDrawer = async () => {
    await act(async () => {
      root.render(
        <CreateBucketDrawer
          open
          service={service}
          onClose={onClose}
          onCreated={onCreated}
        />
      );
    });
  };

  it('starts on "Get started" with later steps collapsed and Create disabled', async () => {
    await renderDrawer();

    expect(query('#create-bucket-name-input')).not.toBeNull();
    expect(continueButton(0)).not.toBeNull();
    expect(continueButton(0).disabled).toBe(true);
    // Later steps show only their heading – no editable controls yet
    expect(query('#create-bucket-location-multi-region')).toBeNull();
    expect(query('#create-bucket-autoclass')).toBeNull();
    expect(footerButton('Create').disabled).toBe(true);
  });

  it('validates the bucket name before allowing Continue', async () => {
    await renderDrawer();
    const nameInput = query<HTMLInputElement>('#create-bucket-name-input');

    await act(async () => {
      setInputValue(nameInput, 'Invalid_Bucket');
    });
    expect(continueButton(0).disabled).toBe(true);

    await act(async () => {
      setInputValue(nameInput, 'goog-bucket');
    });
    expect(continueButton(0).disabled).toBe(true);

    await act(async () => {
      setInputValue(nameInput, 'my-valid-bucket');
    });
    expect(continueButton(0).disabled).toBe(false);
  });

  it('walks through every step with Continue, enabling the controls of each step in turn', async () => {
    await renderDrawer();
    await act(async () => {
      setInputValue(
        query<HTMLInputElement>('#create-bucket-name-input'),
        'my-valid-bucket'
      );
    });

    // Step 1 -> Step 2 (location)
    await act(async () => {
      continueButton(0).click();
    });
    expect(query('#create-bucket-name-input')).toBeNull();
    expect(query('#create-bucket-location-multi-region')).not.toBeNull();
    expect(query('#create-bucket-multi-region-select')).not.toBeNull();
    // Completed step collapses to a summary
    expect(
      query('[data-testid="create-bucket-step-0"]')?.textContent
    ).toContain('my-valid-bucket');

    // Switch to Dual-region and check the dual-region selector appears
    await act(async () => {
      query<HTMLElement>('#create-bucket-location-dual-region').click();
    });
    expect(query('#create-bucket-dual-region-select')).not.toBeNull();
    expect(query('#create-bucket-multi-region-select')).toBeNull();

    // Switch to Region – regions get loaded from the service
    await act(async () => {
      query<HTMLElement>('#create-bucket-location-region').click();
    });
    expect(service.getRegions).toHaveBeenCalled();
    // Flush the resolved regions promise
    await act(async () => {
      await Promise.resolve();
    });
    expect(query('#create-bucket-region-select')).not.toBeNull();

    // Step 2 -> Step 3 (storage class)
    await act(async () => {
      continueButton(1).click();
    });
    expect(query('#create-bucket-autoclass')).not.toBeNull();
    expect(query('#create-bucket-storage-class-nearline')).not.toBeNull();
    await act(async () => {
      query<HTMLElement>('#create-bucket-storage-class-nearline').click();
    });
    await act(async () => {
      query<HTMLElement>('#create-bucket-autoclass').click();
    });
    // Autoclass hides the explicit storage class list
    expect(query('#create-bucket-storage-class-nearline')).toBeNull();

    // Step 3 -> Step 4 (access control)
    await act(async () => {
      continueButton(2).click();
    });
    expect(query('#create-bucket-public-access-prevention')).not.toBeNull();
    expect(query('#create-bucket-access-fine-grained')).not.toBeNull();

    // Step 4 -> Step 5 (data protection)
    await act(async () => {
      continueButton(3).click();
    });
    expect(query('#create-bucket-soft-delete')).not.toBeNull();
    expect(query('#create-bucket-object-versioning')).not.toBeNull();
    expect(query('#create-bucket-encryption-kms')).not.toBeNull();
    // Last step has no Continue button
    expect(query('[data-testid="create-bucket-continue-4"]')).toBeNull();

    // Completed step headers are clickable to re-open that step
    await act(async () => {
      query<HTMLElement>('[data-testid="create-bucket-step-header-1"]').click();
    });
    expect(query('#create-bucket-location-region')).not.toBeNull();
    expect(query('#create-bucket-soft-delete')).toBeNull();
  });

  it('creates the bucket with the configured options and reports the name back', async () => {
    await renderDrawer();
    await act(async () => {
      setInputValue(
        query<HTMLInputElement>('#create-bucket-name-input'),
        'my-valid-bucket'
      );
    });

    // Labels
    await act(async () => {
      query<HTMLElement>('.create-bucket-labels-header').click();
    });
    await act(async () => {
      query<HTMLButtonElement>('#create-bucket-add-label-btn').click();
    });
    await act(async () => {
      setInputValue(
        query<HTMLInputElement>('#create-bucket-label-key-0'),
        'env'
      );
      setInputValue(
        query<HTMLInputElement>('#create-bucket-label-value-0'),
        'dev'
      );
    });

    await act(async () => {
      continueButton(0).click();
    });
    await act(async () => {
      query<HTMLElement>('#create-bucket-location-dual-region').click();
    });
    await act(async () => {
      continueButton(1).click();
    });
    await act(async () => {
      query<HTMLElement>('#create-bucket-storage-class-coldline').click();
    });
    await act(async () => {
      continueButton(2).click();
    });
    await act(async () => {
      query<HTMLElement>('#create-bucket-access-fine-grained').click();
    });
    await act(async () => {
      continueButton(3).click();
    });
    await act(async () => {
      query<HTMLElement>('#create-bucket-object-versioning').click();
    });
    await act(async () => {
      query<HTMLElement>('#create-bucket-soft-delete-custom').click();
    });
    await act(async () => {
      setInputValue(
        query<HTMLInputElement>('#create-bucket-soft-delete-days'),
        '14'
      );
    });

    expect(footerButton('Create').disabled).toBe(false);
    await act(async () => {
      footerButton('Create').click();
    });

    expect(service.createStorageBucket).toHaveBeenCalledWith(
      'my-valid-bucket',
      undefined,
      expect.objectContaining({
        locationType: 'dual-region',
        location: 'nam4',
        autoclass: false,
        storageClass: 'COLDLINE',
        hierarchicalNamespace: false,
        publicAccessPrevention: true,
        uniformBucketLevelAccess: false,
        objectVersioning: true,
        softDeleteRetentionDays: 14,
        labels: { env: 'dev' }
      })
    );
    expect(onCreated).toHaveBeenCalledWith('my-valid-bucket');
  });

  it('allows creating from the first step with defaults once the name is valid', async () => {
    await renderDrawer();
    await act(async () => {
      setInputValue(
        query<HTMLInputElement>('#create-bucket-name-input'),
        'quick-bucket'
      );
    });
    expect(footerButton('Create').disabled).toBe(false);
    await act(async () => {
      footerButton('Create').click();
    });
    expect(service.createStorageBucket).toHaveBeenCalledWith(
      'quick-bucket',
      undefined,
      expect.objectContaining({
        locationType: 'multi-region',
        location: 'us',
        storageClass: 'STANDARD',
        uniformBucketLevelAccess: true,
        publicAccessPrevention: true
      })
    );
    expect(onCreated).toHaveBeenCalledWith('quick-bucket');
  });

  it('shows the API error and keeps the drawer open when creation fails', async () => {
    (service.createStorageBucket as jest.Mock).mockRejectedValue(
      new Error('Bucket already exists')
    );
    await renderDrawer();
    await act(async () => {
      setInputValue(
        query<HTMLInputElement>('#create-bucket-name-input'),
        'taken-bucket'
      );
    });
    await act(async () => {
      footerButton('Create').click();
    });
    expect(query('#create-bucket-error-text')?.textContent).toContain(
      'Bucket already exists'
    );
    expect(onCreated).not.toHaveBeenCalled();
    expect(footerButton('Create').disabled).toBe(false);
  });
});
