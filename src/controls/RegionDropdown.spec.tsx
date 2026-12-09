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

import React from 'react';
import { act } from 'react-dom/test-utils';
import { createRoot, Root } from 'react-dom/client';
import { RegionDropdown } from './RegionDropdown';
import { useRegion } from '../utils/regionService';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('../utils/regionService', () => ({
  useRegion: jest.fn()
}));

const mockUseRegion = useRegion as jest.Mock;

const DEFAULT_REGIONS = [
  { name: 'us-central1' },
  { name: 'us-east1' },
  { name: 'europe-west1' }
];

const DEFAULT_REGION_NAMES = DEFAULT_REGIONS.map(r => r.name);

describe('RegionDropdown', () => {
  let container: HTMLDivElement;
  let root: Root | null = null;
  let mockOnRegionChange: jest.Mock;

  const suppressInvalidAutocompleteValueWarning = () => {
    const originalWarn = console.warn;
    jest.spyOn(console, 'warn').mockImplementation((...args: unknown[]) => {
      if (
        typeof args[0] === 'string' &&
        args[0].includes('MUI: The value provided to Autocomplete is invalid')
      ) {
        return;
      }
      originalWarn(...args);
    });
  };

  const getInput = (): HTMLInputElement => {
    const input = container.querySelector('input[role="combobox"]');
    expect(input).not.toBeNull();
    return input as HTMLInputElement;
  };

  const getOptions = (): HTMLElement[] =>
    Array.from(document.body.querySelectorAll('[role="option"]'));

  const getOptionTexts = (): string[] =>
    getOptions().map(option => option.textContent ?? '');

  const openDropdown = () => {
    const openButton = container.querySelector(
      'button[aria-label="Open"]'
    ) as HTMLButtonElement | null;
    expect(openButton).not.toBeNull();
    act(() => {
      openButton?.click();
    });
  };

  const typeIntoInput = (value: string) => {
    const input = getInput();
    const nativeSetter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value'
    )?.set;
    act(() => {
      input.focus();
      nativeSetter?.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  };

  const renderDropdown = (
    props: Partial<React.ComponentProps<typeof RegionDropdown>> = {}
  ) => {
    const mergedProps: React.ComponentProps<typeof RegionDropdown> = {
      projectId: 'test-project',
      region: 'us-central1',
      onRegionChange: mockOnRegionChange,
      ...props
    };

    act(() => {
      root?.render(<RegionDropdown {...mergedProps} />);
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockOnRegionChange = jest.fn();
    mockUseRegion.mockReturnValue(DEFAULT_REGIONS);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    if (root) {
      act(() => {
        root?.unmount();
      });
      root = null;
    }
    container.remove();
    jest.restoreAllMocks();
  });

  describe('initial rendering and input display', () => {
    it('renders a combobox input associated with the "Region*" label', () => {
      renderDropdown();

      const input = getInput();
      const label = container.querySelector('label');
      expect(label).not.toBeNull();
      expect(label?.textContent).toBe('Region*');
      expect(label?.htmlFor).toBe(input.id);
    });

    it('displays the provided region prop in the combobox input', () => {
      renderDropdown({ region: 'us-east1' });

      expect(getInput().value).toBe('us-east1');
    });

    it('displays an empty input value when region is an empty string', () => {
      suppressInvalidAutocompleteValueWarning();
      renderDropdown({ region: '' });

      expect(getInput().value).toBe('');
    });

    it('updates the displayed input value when the region prop changes on re-render', () => {
      renderDropdown({ region: 'us-central1' });
      expect(getInput().value).toBe('us-central1');

      renderDropdown({ region: 'europe-west1' });
      expect(getInput().value).toBe('europe-west1');
    });

    it('renders the dropdown popup inside a Paper component with elevation 8', () => {
      renderDropdown();
      openDropdown();

      const listbox = document.body.querySelector('[role="listbox"]');
      expect(listbox).not.toBeNull();
      const paper = listbox?.closest('.MuiPaper-root');
      expect(paper).not.toBeNull();
      expect(paper?.classList.contains('MuiPaper-elevation8')).toBe(true);
    });
  });

  describe('useRegion integration and option mapping', () => {
    it('calls useRegion with the provided projectId on mount', () => {
      renderDropdown({ projectId: 'project-alpha' });

      expect(mockUseRegion).toHaveBeenCalledWith('project-alpha');
    });

    it('calls useRegion with an empty string when projectId is empty', () => {
      suppressInvalidAutocompleteValueWarning();
      mockUseRegion.mockReturnValue([]);
      renderDropdown({ projectId: '', region: '' });

      expect(mockUseRegion).toHaveBeenCalledWith('');
      openDropdown();
      expect(getOptions()).toHaveLength(0);
    });

    it('maps region objects from useRegion to string options in the dropdown listbox', () => {
      renderDropdown();
      openDropdown();

      expect(getOptionTexts()).toEqual(DEFAULT_REGION_NAMES);
    });

    it('renders "No options" inside the elevation 8 Paper when useRegion returns an empty list', () => {
      suppressInvalidAutocompleteValueWarning();
      mockUseRegion.mockReturnValue([]);
      renderDropdown({ region: '' });

      openDropdown();

      expect(getOptions()).toHaveLength(0);
      const paper = document.body.querySelector(
        '[role="presentation"] .MuiPaper-root'
      );
      expect(paper).not.toBeNull();
      expect(paper?.classList.contains('MuiPaper-elevation8')).toBe(true);
      expect(paper?.textContent).toBe('No options');
    });

    it('calls useRegion with the updated projectId and refreshes options when projectId changes', () => {
      const projectARegions = [{ name: 'us-central1' }, { name: 'us-west1' }];
      const projectBRegions = [
        { name: 'asia-east1' },
        { name: 'australia-southeast1' }
      ];
      mockUseRegion.mockImplementation((projectId: string) =>
        projectId === 'project-b' ? projectBRegions : projectARegions
      );

      renderDropdown({ projectId: 'project-a', region: 'us-central1' });
      openDropdown();
      expect(getOptionTexts()).toEqual(['us-central1', 'us-west1']);

      renderDropdown({ projectId: 'project-b', region: 'asia-east1' });
      expect(mockUseRegion).toHaveBeenLastCalledWith('project-b');
      expect(getOptionTexts()).toEqual(['asia-east1', 'australia-southeast1']);
    });

    it('populates options when useRegion transitions from empty to loaded regions', () => {
      suppressInvalidAutocompleteValueWarning();
      mockUseRegion.mockReturnValueOnce([]);
      renderDropdown({ region: '' });

      openDropdown();
      expect(getOptions()).toHaveLength(0);

      mockUseRegion.mockReturnValue(DEFAULT_REGIONS);
      renderDropdown({ region: 'us-central1' });

      expect(getOptionTexts()).toEqual(DEFAULT_REGION_NAMES);
      expect(getInput().value).toBe('us-central1');
    });

    it('does not remap region names when re-rendered with the same regions array reference', () => {
      const initialRegions = [{ name: 'us-central1' }, { name: 'us-east1' }];
      const mapSpy = jest.spyOn(initialRegions, 'map');
      mockUseRegion.mockReturnValue(initialRegions);

      renderDropdown({ region: 'us-central1' });
      expect(mapSpy).toHaveBeenCalledTimes(1);

      renderDropdown({ region: 'us-east1' });
      expect(mapSpy).toHaveBeenCalledTimes(1);
    });

    it('remaps and displays updated options when useRegion returns a new regions array reference', () => {
      mockUseRegion.mockReturnValue([{ name: 'us-central1' }]);
      renderDropdown({ region: 'us-central1' });

      mockUseRegion.mockReturnValue([
        { name: 'europe-west4' },
        { name: 'europe-north1' }
      ]);
      renderDropdown({ region: 'europe-west4' });
      openDropdown();

      expect(getOptionTexts()).toEqual(['europe-west4', 'europe-north1']);
    });
  });

  describe('options display, selection highlighting, and filtering', () => {
    it('marks the currently selected region option with aria-selected="true"', () => {
      renderDropdown({ region: 'us-east1' });
      openDropdown();

      const options = getOptions();
      expect(options[0].getAttribute('aria-selected')).toBe('false');
      expect(options[1].getAttribute('aria-selected')).toBe('true');
      expect(options[2].getAttribute('aria-selected')).toBe('false');
    });

    it('filters visible region options based on typed search input', () => {
      renderDropdown();

      typeIntoInput('eu');

      expect(getOptionTexts()).toEqual(['europe-west1']);
    });

    it('displays "No options" when typed input matches no regions', () => {
      renderDropdown();

      typeIntoInput('nonexistent-region');

      expect(getOptions()).toHaveLength(0);
      const paper = document.body.querySelector(
        '[role="presentation"] .MuiPaper-root'
      );
      expect(paper?.textContent).toBe('No options');
    });

    it('displays a region value not present in options without marking any option selected', () => {
      suppressInvalidAutocompleteValueWarning();
      mockUseRegion.mockReturnValue([
        { name: 'asia-east1' },
        { name: 'asia-south1' }
      ]);
      renderDropdown({ region: 'us-central1' });

      expect(getInput().value).toBe('us-central1');

      openDropdown();
      const options = getOptions();
      expect(getOptionTexts()).toEqual(['asia-east1', 'asia-south1']);
      expect(options[0].getAttribute('aria-selected')).toBe('false');
      expect(options[1].getAttribute('aria-selected')).toBe('false');
    });

    it('invokes onRegionChange when selecting a valid option after an out-of-options region value', () => {
      suppressInvalidAutocompleteValueWarning();
      mockUseRegion.mockReturnValue([
        { name: 'asia-east1' },
        { name: 'asia-south1' }
      ]);
      renderDropdown({ region: 'us-central1' });

      openDropdown();
      act(() => {
        getOptions()[0].click();
      });

      expect(mockOnRegionChange).toHaveBeenCalledTimes(1);
      expect(mockOnRegionChange).toHaveBeenCalledWith('asia-east1');
    });
  });

  describe('selection, clearing, and callback behavior', () => {
    it('invokes onRegionChange with the selected region name when an option is clicked', () => {
      renderDropdown({ region: 'us-central1' });
      openDropdown();

      act(() => {
        getOptions()[2].click();
      });

      expect(mockOnRegionChange).toHaveBeenCalledTimes(1);
      expect(mockOnRegionChange).toHaveBeenCalledWith('europe-west1');
    });

    it('invokes onRegionChange with an empty string when the clear button is clicked', () => {
      renderDropdown({ region: 'us-central1' });

      const clearButton = container.querySelector(
        'button[aria-label="Clear"]'
      ) as HTMLButtonElement | null;
      expect(clearButton).not.toBeNull();

      act(() => {
        clearButton?.click();
      });

      expect(mockOnRegionChange).toHaveBeenCalledTimes(1);
      expect(mockOnRegionChange).toHaveBeenCalledWith('');
    });

    it('invokes onRegionChange with the selected region when navigating with keyboard and pressing Enter', () => {
      renderDropdown({ region: 'us-central1' });
      const input = getInput();

      act(() => {
        input.focus();
        input.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
        );
      });
      act(() => {
        input.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
        );
      });
      act(() => {
        input.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
        );
      });

      expect(mockOnRegionChange).toHaveBeenCalledTimes(1);
      expect(mockOnRegionChange).toHaveBeenCalledWith('us-east1');
    });

    it('invokes onRegionChange after filtering options by typing and clicking the matched option', () => {
      renderDropdown({ region: 'us-central1' });

      typeIntoInput('east');
      expect(getOptionTexts()).toEqual(['us-east1']);

      act(() => {
        getOptions()[0].click();
      });

      expect(mockOnRegionChange).toHaveBeenCalledTimes(1);
      expect(mockOnRegionChange).toHaveBeenCalledWith('us-east1');
    });

    it('uses the latest onRegionChange callback after re-render', () => {
      const nextOnRegionChange = jest.fn();
      renderDropdown({ onRegionChange: mockOnRegionChange });
      renderDropdown({ onRegionChange: nextOnRegionChange });
      openDropdown();

      act(() => {
        getOptions()[1].click();
      });

      expect(mockOnRegionChange).not.toHaveBeenCalled();
      expect(nextOnRegionChange).toHaveBeenCalledTimes(1);
      expect(nextOnRegionChange).toHaveBeenCalledWith('us-east1');
    });

    it('does not invoke onRegionChange when the dropdown is closed with Escape without changing selection', () => {
      renderDropdown({ region: 'us-central1' });
      openDropdown();
      expect(document.body.querySelector('[role="listbox"]')).not.toBeNull();

      act(() => {
        getInput().dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
        );
      });

      expect(document.body.querySelector('[role="listbox"]')).toBeNull();
      expect(mockOnRegionChange).not.toHaveBeenCalled();
    });
  });
});
