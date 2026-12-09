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
import { renderToStaticMarkup } from 'react-dom/server';
import { ReactWidget } from '@jupyterlab/apputils';
import { TitleComponent, TitleWidget } from './SidePanelTitleWidget';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

describe('SidePanelTitleWidget', () => {
  let container: HTMLDivElement;
  let root: Root | null = null;
  let createdWidgets: TitleWidget[];

  const renderComponent = (
    props: Partial<React.ComponentProps<typeof TitleComponent>> = {}
  ) => {
    const mergedProps: React.ComponentProps<typeof TitleComponent> = {
      titleStr: 'Dataset Explorer',
      isPreview: false,
      ...props
    };

    act(() => {
      root?.render(<TitleComponent {...mergedProps} />);
    });
  };

  const renderStaticDocument = (
    props: Partial<React.ComponentProps<typeof TitleComponent>> = {}
  ): Document => {
    const mergedProps: React.ComponentProps<typeof TitleComponent> = {
      titleStr: 'Dataset Explorer',
      isPreview: false,
      ...props
    };
    const markup = renderToStaticMarkup(<TitleComponent {...mergedProps} />);
    return new DOMParser().parseFromString(markup, 'text/html');
  };

  const getRootDiv = (): HTMLDivElement => {
    const rootDiv = container.firstElementChild;
    expect(rootDiv).not.toBeNull();
    return rootDiv as HTMLDivElement;
  };

  const getTitleGroupSpans = (): HTMLSpanElement[] => {
    const refreshContainer = container.querySelector(
      '.dataset-explorer-refresh-container'
    );
    expect(refreshContainer).not.toBeNull();
    const titleGroup = refreshContainer?.firstElementChild;
    expect(titleGroup).not.toBeNull();
    return Array.from(titleGroup?.querySelectorAll('span') ?? []);
  };

  const getRefreshControl = (): HTMLSpanElement | null =>
    container.querySelector('[aria-label="dataset-explorer-refresh"]');

  const getLoader = (): HTMLElement | null =>
    container.querySelector('[data-testid="loader"]');

  const createWidget = (titleStr: string, isPreview: boolean): TitleWidget => {
    const widget = new TitleWidget(titleStr, isPreview);
    createdWidgets.push(widget);
    return widget;
  };

  beforeEach(() => {
    jest.clearAllMocks();
    createdWidgets = [];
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
    createdWidgets.forEach(widget => {
      if (!widget.isDisposed) {
        widget.dispose();
      }
    });
    container.remove();
    jest.restoreAllMocks();
  });

  describe('TitleComponent', () => {
    describe('title rendering and container styling', () => {
      it('renders the provided title text inside the refresh container', () => {
        renderComponent({ titleStr: 'Dataset Explorer', isPreview: false });

        const spans = getTitleGroupSpans();
        expect(spans).toHaveLength(1);
        expect(spans[0].textContent).toBe('Dataset Explorer');
      });

      it('renders cleanly when titleStr is an empty string', () => {
        renderComponent({ titleStr: '', isPreview: false });

        const spans = getTitleGroupSpans();
        expect(spans).toHaveLength(1);
        expect(spans[0].textContent).toBe('');
      });

      it('updates the displayed title text when titleStr changes on re-render', () => {
        renderComponent({ titleStr: 'Dataset Explorer' });
        expect(getTitleGroupSpans()[0].textContent).toBe('Dataset Explorer');

        renderComponent({ titleStr: 'BigQuery Explorer' });
        expect(getTitleGroupSpans()[0].textContent).toBe('BigQuery Explorer');
      });

      it('applies default typography and spacing styles to the root container', () => {
        renderComponent();

        const rootDiv = getRootDiv();
        expect(rootDiv.style.padding).toBe('10px 14px');
        expect(rootDiv.style.textTransform).toBe('none');
        expect(rootDiv.style.fontFamily).toBe('Roboto');
        expect(rootDiv.style.fontSize).toBe('15px');
        expect(rootDiv.style.fontWeight).toBe('600');
        expect(rootDiv.style.letterSpacing).toBe('0');
      });

      it('applies JupyterLab CSS variable border and background styles to the root container', () => {
        // JSDOM's cssstyle drops CSS custom-property values on element.style;
        // inspect the serialized style attribute produced by React.
        const doc = renderStaticDocument();
        const styleAttr =
          doc.body.firstElementChild?.getAttribute('style') ?? '';

        expect(styleAttr).toContain(
          'border-bottom:var(--jp-border-width) solid var(--jp-border-color2)'
        );
        expect(styleAttr).toContain('background:var(--jp-layout-color1)');
      });

      it('merges custom styles onto the root container while preserving default styles', () => {
        renderComponent({
          styles: {
            marginTop: '8px',
            color: 'rgb(10, 20, 30)'
          }
        });

        const rootDiv = getRootDiv();
        expect(rootDiv.style.marginTop).toBe('8px');
        expect(rootDiv.style.color).toBe('rgb(10, 20, 30)');
        expect(rootDiv.style.padding).toBe('10px 14px');
        expect(rootDiv.style.fontFamily).toBe('Roboto');
        expect(rootDiv.style.fontSize).toBe('15px');
      });

      it('allows custom styles to override default root container styles', () => {
        renderComponent({
          styles: {
            padding: '4px 8px',
            fontSize: '18px',
            fontWeight: 400
          }
        });

        const rootDiv = getRootDiv();
        expect(rootDiv.style.padding).toBe('4px 8px');
        expect(rootDiv.style.fontSize).toBe('18px');
        expect(rootDiv.style.fontWeight).toBe('400');
        expect(rootDiv.style.fontFamily).toBe('Roboto');
        expect(rootDiv.style.textTransform).toBe('none');
      });

      it('updates custom styles when the styles prop changes on re-render', () => {
        renderComponent({ styles: { color: 'rgb(10, 20, 30)' } });
        expect(getRootDiv().style.color).toBe('rgb(10, 20, 30)');

        renderComponent({ styles: { color: 'rgb(40, 50, 60)' } });
        expect(getRootDiv().style.color).toBe('rgb(40, 50, 60)');
      });

      it('removes previously applied custom styles when styles becomes undefined on re-render', () => {
        renderComponent({ styles: { color: 'rgb(10, 20, 30)' } });
        expect(getRootDiv().style.color).toBe('rgb(10, 20, 30)');

        renderComponent({ styles: undefined });
        expect(getRootDiv().style.color).toBe('');
        expect(getRootDiv().style.padding).toBe('10px 14px');
      });
    });

    describe('preview badge', () => {
      it('does not render the PREVIEW badge when isPreview is false', () => {
        renderComponent({ isPreview: false });

        const spans = getTitleGroupSpans();
        expect(spans).toHaveLength(1);
        expect(container.textContent).not.toContain('PREVIEW');
      });

      it('renders the PREVIEW badge with expected inline styles when isPreview is true', () => {
        renderComponent({ isPreview: true });

        const spans = getTitleGroupSpans();
        expect(spans).toHaveLength(2);

        const previewBadge = spans[1];
        expect(previewBadge.textContent).toBe('PREVIEW');
        expect(previewBadge.style.marginLeft).toBe('5px');
        expect(previewBadge.style.fontSize).toBe('13px');
        expect(previewBadge.style.padding).toBe('2px');

        const staticDoc = renderStaticDocument({ isPreview: true });
        const staticSpans = staticDoc.querySelectorAll(
          '.dataset-explorer-refresh-container > div > span'
        );
        const badgeStyleAttr = staticSpans[1]?.getAttribute('style') ?? '';
        expect(badgeStyleAttr).toContain(
          'background-color:var(--jp-inverse-layout-color2)'
        );
        expect(badgeStyleAttr).toContain(
          'color:var(--jp-ui-inverse-font-color1)'
        );
      });

      it('toggles the PREVIEW badge when isPreview changes on re-render', () => {
        renderComponent({ isPreview: false });
        expect(getTitleGroupSpans()).toHaveLength(1);

        renderComponent({ isPreview: true });
        expect(getTitleGroupSpans()).toHaveLength(2);
        expect(getTitleGroupSpans()[1].textContent).toBe('PREVIEW');

        renderComponent({ isPreview: false });
        expect(getTitleGroupSpans()).toHaveLength(1);
        expect(container.textContent).not.toContain('PREVIEW');
      });
    });

    describe('refresh control and loading state', () => {
      it('does not render the refresh control when getBigQueryProjects is omitted', () => {
        renderComponent({ getBigQueryProjects: undefined });

        expect(getRefreshControl()).toBeNull();
        expect(getLoader()).toBeNull();
      });

      it('does not render the refresh control when isLoading is true without getBigQueryProjects', () => {
        renderComponent({
          getBigQueryProjects: undefined,
          isLoading: true
        });

        expect(getRefreshControl()).toBeNull();
        expect(getLoader()).toBeNull();
      });

      it('renders the refresh control with expected aria-label, class, and pointer cursor when idle', () => {
        renderComponent({ getBigQueryProjects: jest.fn() });

        const refreshControl = getRefreshControl();
        expect(refreshControl).not.toBeNull();
        expect(
          refreshControl?.classList.contains('dataset-explorer-refresh')
        ).toBe(true);
        expect(refreshControl?.style.cursor).toBe('pointer');
      });

      it('renders the refresh LabIcon and hides the loader when isLoading is omitted', () => {
        renderComponent({ getBigQueryProjects: jest.fn() });

        const refreshControl = getRefreshControl();
        expect(refreshControl).not.toBeNull();
        expect(getLoader()).toBeNull();

        const iconWrapper = refreshControl?.querySelector('div');
        expect(iconWrapper).not.toBeNull();
        expect(iconWrapper?.classList.contains('icon-white')).toBe(true);
        expect(iconWrapper?.classList.contains('logo-alignment-style')).toBe(
          true
        );

        const svgEl = iconWrapper?.querySelector('svg');
        expect(svgEl).not.toBeNull();
        expect(svgEl?.getAttribute('data-icon')).toBe(
          'launcher:refresh-dataset-explorer-icon'
        );
      });

      it('renders the refresh LabIcon with pointer cursor when isLoading is explicitly false', () => {
        renderComponent({
          getBigQueryProjects: jest.fn(),
          isLoading: false
        });

        const refreshControl = getRefreshControl();
        expect(refreshControl?.style.cursor).toBe('pointer');
        expect(getLoader()).toBeNull();
        expect(
          refreshControl?.querySelector(
            'svg[data-icon="launcher:refresh-dataset-explorer-icon"]'
          )
        ).not.toBeNull();
      });

      it('invokes getBigQueryProjects on each click when not loading', () => {
        const mockRefresh = jest.fn();
        renderComponent({
          getBigQueryProjects: mockRefresh,
          isLoading: false
        });

        const refreshControl = getRefreshControl();
        expect(refreshControl).not.toBeNull();

        act(() => {
          refreshControl?.click();
          refreshControl?.click();
        });

        expect(mockRefresh).toHaveBeenCalledTimes(2);
      });

      it('invokes the latest getBigQueryProjects callback after re-render', () => {
        const firstRefresh = jest.fn();
        const secondRefresh = jest.fn();

        renderComponent({ getBigQueryProjects: firstRefresh });
        renderComponent({ getBigQueryProjects: secondRefresh });

        act(() => {
          getRefreshControl()?.click();
        });

        expect(firstRefresh).not.toHaveBeenCalled();
        expect(secondRefresh).toHaveBeenCalledTimes(1);
      });

      it('renders the CircularProgress loader and hides the refresh icon when isLoading is true', () => {
        renderComponent({
          getBigQueryProjects: jest.fn(),
          isLoading: true
        });

        const refreshControl = getRefreshControl();
        expect(refreshControl).not.toBeNull();

        const loader = getLoader();
        expect(loader).not.toBeNull();
        expect(loader?.getAttribute('role')).toBe('progressbar');
        expect(loader?.getAttribute('aria-label')).toBe('Loading Spinner');
        expect(loader?.classList.contains('spin-loader-custom-style')).toBe(
          true
        );
        expect(loader?.style.width).toBe('16px');
        expect(loader?.style.height).toBe('16px');
        expect(
          refreshControl?.querySelector(
            'svg[data-icon="launcher:refresh-dataset-explorer-icon"]'
          )
        ).toBeNull();
      });

      it('applies wait cursor to the refresh control when isLoading is true', () => {
        renderComponent({
          getBigQueryProjects: jest.fn(),
          isLoading: true
        });

        expect(getRefreshControl()?.style.cursor).toBe('wait');
      });

      it('does not invoke getBigQueryProjects when clicked while isLoading is true', () => {
        const mockRefresh = jest.fn();
        renderComponent({
          getBigQueryProjects: mockRefresh,
          isLoading: true
        });

        act(() => {
          getRefreshControl()?.click();
        });

        expect(mockRefresh).not.toHaveBeenCalled();
      });

      it('restores the refresh icon, pointer cursor, and clickability when isLoading transitions from true to false', () => {
        const mockRefresh = jest.fn();

        renderComponent({
          getBigQueryProjects: mockRefresh,
          isLoading: true
        });
        expect(getLoader()).not.toBeNull();
        expect(getRefreshControl()?.style.cursor).toBe('wait');
        act(() => {
          getRefreshControl()?.click();
        });
        expect(mockRefresh).not.toHaveBeenCalled();

        renderComponent({
          getBigQueryProjects: mockRefresh,
          isLoading: false
        });
        expect(getLoader()).toBeNull();
        expect(getRefreshControl()?.style.cursor).toBe('pointer');
        expect(
          getRefreshControl()?.querySelector(
            'svg[data-icon="launcher:refresh-dataset-explorer-icon"]'
          )
        ).not.toBeNull();
        act(() => {
          getRefreshControl()?.click();
        });
        expect(mockRefresh).toHaveBeenCalledTimes(1);
      });

      it('renders title, PREVIEW badge, and interactive refresh control together when all are enabled', () => {
        const mockRefresh = jest.fn();
        renderComponent({
          titleStr: 'Dataset Explorer',
          isPreview: true,
          getBigQueryProjects: mockRefresh,
          isLoading: false
        });

        const spans = getTitleGroupSpans();
        expect(spans).toHaveLength(2);
        expect(spans[0].textContent).toBe('Dataset Explorer');
        expect(spans[1].textContent).toBe('PREVIEW');
        expect(getRefreshControl()).not.toBeNull();

        act(() => {
          getRefreshControl()?.click();
        });
        expect(mockRefresh).toHaveBeenCalledTimes(1);
      });
    });
  });

  describe('TitleWidget', () => {
    it('extends ReactWidget', () => {
      const widget = createWidget('Dataset Explorer', false);

      expect(widget).toBeInstanceOf(ReactWidget);
    });

    it('sets flexShrink to "0" on its DOM node in the constructor', () => {
      const widget = createWidget('Dataset Explorer', false);

      expect(widget.node.style.flexShrink).toBe('0');
    });

    it('returns a TitleComponent React element with the configured props from render()', () => {
      const widget = createWidget('Dataproc Clusters', true);

      const element = widget.render();

      expect(element.type).toBe(TitleComponent);
      expect(element.props).toEqual({
        titleStr: 'Dataproc Clusters',
        isPreview: true
      });
    });

    it('renders the title without PREVIEW badge or refresh control when isPreview is false', () => {
      const widget = createWidget('Dataproc Clusters', false);

      act(() => {
        root?.render(widget.render());
      });

      const spans = getTitleGroupSpans();
      expect(spans).toHaveLength(1);
      expect(spans[0].textContent).toBe('Dataproc Clusters');
      expect(container.textContent).not.toContain('PREVIEW');
      expect(getRefreshControl()).toBeNull();
    });

    it('renders the title with the PREVIEW badge and without refresh control when isPreview is true', () => {
      const widget = createWidget('Dataset Explorer', true);

      act(() => {
        root?.render(widget.render());
      });

      const spans = getTitleGroupSpans();
      expect(spans).toHaveLength(2);
      expect(spans[0].textContent).toBe('Dataset Explorer');
      expect(spans[1].textContent).toBe('PREVIEW');
      expect(getRefreshControl()).toBeNull();
    });

    it('renders cleanly when titleStr is an empty string', () => {
      const widget = createWidget('', false);

      act(() => {
        root?.render(widget.render());
      });

      const spans = getTitleGroupSpans();
      expect(spans).toHaveLength(1);
      expect(spans[0].textContent).toBe('');
      expect(container.textContent).not.toContain('PREVIEW');
    });

    it('disposes cleanly via ReactWidget.dispose', () => {
      const widget = createWidget('Dataset Explorer', false);

      expect(widget.isDisposed).toBe(false);
      widget.dispose();
      expect(widget.isDisposed).toBe(true);
    });
  });
});
