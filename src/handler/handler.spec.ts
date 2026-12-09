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

import { ServerConnection } from '@jupyterlab/services';
import { requestAPI } from './handler';

/** A fetch response with the given status, body text, and optional statusText. */
const mockResponse = (
  status: number,
  body: string,
  statusText = ''
): Response =>
  ({
    ok: status >= 200 && status < 300,
    status,
    statusText,
    text: async () => body
  } as Response);

/** Asserts that a promise rejects with an instance of the expected Error class. */
const expectRejection = async <E extends Error>(
  promise: Promise<unknown>,
  ErrorClass: new (...args: any[]) => E
): Promise<E> => {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(ErrorClass);
    return error as E;
  }
  throw new Error(
    `Expected promise to reject with ${ErrorClass.name}, but it resolved`
  );
};

describe('requestAPI', () => {
  let settings: ServerConnection.ISettings;
  let makeSettingsSpy: jest.SpyInstance;
  let makeRequestSpy: jest.SpyInstance;
  let consoleLogSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    settings = {
      baseUrl: 'http://localhost/'
    } as ServerConnection.ISettings;
    makeSettingsSpy = jest
      .spyOn(ServerConnection, 'makeSettings')
      .mockReturnValue(settings);
    makeRequestSpy = jest.spyOn(ServerConnection, 'makeRequest');
    consoleLogSpy = jest
      .spyOn(console, 'log')
      .mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('request URL and options construction', () => {
    it('uses default empty endpoint and empty init options when called with no arguments', async () => {
      makeRequestSpy.mockResolvedValueOnce(mockResponse(200, '{"ok": true}'));

      await requestAPI();

      expect(makeSettingsSpy).toHaveBeenCalledTimes(1);
      expect(makeRequestSpy).toHaveBeenCalledTimes(1);
      expect(makeRequestSpy).toHaveBeenCalledWith(
        'http://localhost/dataproc-plugin',
        {},
        settings
      );
    });

    it('joins baseUrl, dataproc-plugin prefix, and endpoint with query parameters', async () => {
      makeRequestSpy.mockResolvedValueOnce(mockResponse(200, '{}'));

      await requestAPI(
        'biglakeCatalogs?endpoint=iceberg&project_id=my-project'
      );

      expect(makeRequestSpy).toHaveBeenCalledWith(
        'http://localhost/dataproc-plugin/biglakeCatalogs?endpoint=iceberg&project_id=my-project',
        {},
        settings
      );
    });

    it('preserves baseUrl subpaths when constructing the request URL', async () => {
      const subpathSettings = {
        baseUrl: 'https://jupyter.example.com/user/alice/'
      } as ServerConnection.ISettings;
      makeSettingsSpy.mockReturnValueOnce(subpathSettings);
      makeRequestSpy.mockResolvedValueOnce(mockResponse(200, '{}'));

      await requestAPI('settings');

      expect(makeRequestSpy).toHaveBeenCalledWith(
        'https://jupyter.example.com/user/alice/dataproc-plugin/settings',
        {},
        subpathSettings
      );
    });

    it('forwards custom RequestInit options to ServerConnection.makeRequest', async () => {
      const init: RequestInit = {
        method: 'POST',
        body: JSON.stringify({ clusterName: 'cluster-1' }),
        headers: { 'Content-Type': 'application/json' }
      };
      makeRequestSpy.mockResolvedValueOnce(mockResponse(200, '{"id": "1"}'));

      await requestAPI('clusters', init);

      expect(makeRequestSpy).toHaveBeenCalledWith(
        'http://localhost/dataproc-plugin/clusters',
        init,
        settings
      );
    });
  });

  describe('successful responses', () => {
    it('parses and returns a JSON object body without logging', async () => {
      makeRequestSpy.mockResolvedValueOnce(
        mockResponse(200, '{"catalogs": []}')
      );

      await expect(requestAPI('biglakeCatalogs')).resolves.toEqual({
        catalogs: []
      });
      expect(consoleLogSpy).not.toHaveBeenCalled();
    });

    it('parses and returns a JSON array body without logging', async () => {
      makeRequestSpy.mockResolvedValueOnce(
        mockResponse(200, '["us-central1", "us-east1"]')
      );

      await expect(requestAPI<string[]>('regions')).resolves.toEqual([
        'us-central1',
        'us-east1'
      ]);
      expect(consoleLogSpy).not.toHaveBeenCalled();
    });

    it('returns null when a successful response contains JSON null', async () => {
      makeRequestSpy.mockResolvedValueOnce(mockResponse(200, 'null'));

      await expect(requestAPI<null>('settings')).resolves.toBeNull();
      expect(consoleLogSpy).not.toHaveBeenCalled();
    });

    it('returns an empty string without parsing JSON when the response body is empty', async () => {
      const parseSpy = jest.spyOn(JSON, 'parse');
      makeRequestSpy.mockResolvedValueOnce(mockResponse(204, ''));

      await expect(requestAPI<string>('clusters/cluster-1')).resolves.toBe('');
      expect(parseSpy).not.toHaveBeenCalled();
      expect(consoleLogSpy).not.toHaveBeenCalled();
    });

    it('logs and returns raw text when a successful response body is not valid JSON', async () => {
      const response = mockResponse(200, 'plain text payload');
      makeRequestSpy.mockResolvedValueOnce(response);

      await expect(requestAPI<string>('health')).resolves.toBe(
        'plain text payload'
      );
      expect(consoleLogSpy).toHaveBeenCalledTimes(1);
      expect(consoleLogSpy).toHaveBeenCalledWith(
        'Not a JSON response body.',
        response
      );
    });
  });

  describe('network and transport errors', () => {
    it('throws ServerConnection.NetworkError when ServerConnection.makeRequest rejects', async () => {
      const networkCause = new TypeError('Failed to fetch');
      makeRequestSpy.mockRejectedValueOnce(networkCause);

      const error = await expectRejection(
        requestAPI('biglakeCatalogs'),
        ServerConnection.NetworkError
      );

      expect(error.message).toBe('Failed to fetch');
      expect(error.stack).toBe(networkCause.stack);
    });

    it('throws ServerConnection.NetworkError when ServerConnection.makeRequest throws synchronously', async () => {
      const syncError = new Error(
        'Can only be used for notebook server requests'
      );
      makeRequestSpy.mockImplementationOnce(() => {
        throw syncError;
      });

      const error = await expectRejection(
        requestAPI('biglakeCatalogs'),
        ServerConnection.NetworkError
      );

      expect(error.message).toBe(
        'Can only be used for notebook server requests'
      );
      expect(error.stack).toBe(syncError.stack);
    });

    it('propagates the original error when reading response.text() rejects', async () => {
      const textError = new Error('Body stream already read');
      makeRequestSpy.mockResolvedValueOnce({
        ok: true,
        status: 200,
        statusText: 'OK',
        text: jest.fn().mockRejectedValueOnce(textError)
      } as unknown as Response);

      await expect(requestAPI('biglakeCatalogs')).rejects.toBe(textError);
    });
  });

  describe('HTTP error responses', () => {
    it("throws ServerConnection.ResponseError with the server's top-level message", async () => {
      const response = mockResponse(
        403,
        '{"message": "Forbidden by the server"}',
        'Forbidden'
      );
      makeRequestSpy.mockResolvedValueOnce(response);

      const error = await expectRejection(
        requestAPI('biglakeCatalogs'),
        ServerConnection.ResponseError
      );

      expect(error.message).toBe('Forbidden by the server');
      expect(error.response).toBe(response);
      expect(consoleLogSpy).not.toHaveBeenCalled();
    });

    it('prefers top-level data.message over nested data.error.message when both are present', async () => {
      const response = mockResponse(
        400,
        JSON.stringify({
          message: 'Top-level server error',
          error: { code: 400, message: 'Nested Google API error' }
        }),
        'Bad Request'
      );
      makeRequestSpy.mockResolvedValueOnce(response);

      const error = await expectRejection(
        requestAPI('biglakeCatalogs'),
        ServerConnection.ResponseError
      );

      expect(error.message).toBe('Top-level server error');
      expect(error.response).toBe(response);
    });

    it('throws ServerConnection.ResponseError with the message of a Google API error', async () => {
      const body = JSON.stringify({
        error: {
          code: 403,
          message: 'Permission denied on project my-project.'
        }
      });
      const response = mockResponse(403, body, 'Forbidden');
      makeRequestSpy.mockResolvedValueOnce(response);

      const error = await expectRejection(
        requestAPI('biglakeCatalogs'),
        ServerConnection.ResponseError
      );

      expect(error.message).toBe('Permission denied on project my-project.');
      expect(error.response).toBe(response);
      expect(consoleLogSpy).not.toHaveBeenCalled();
    });

    it('falls back to data.error.message when data.message is null', async () => {
      const body = JSON.stringify({
        message: null,
        error: { code: 403, message: 'Fallback Google API error' }
      });
      const response = mockResponse(403, body, 'Forbidden');
      makeRequestSpy.mockResolvedValueOnce(response);

      const error = await expectRejection(
        requestAPI('biglakeCatalogs'),
        ServerConnection.ResponseError
      );

      expect(error.message).toBe('Fallback Google API error');
      expect(error.response).toBe(response);
    });

    it('preserves an empty-string top-level data.message instead of falling back to data.error.message', async () => {
      const body = JSON.stringify({
        message: '',
        error: { code: 400, message: 'Should not be used' }
      });
      const response = mockResponse(400, body, 'Bad Request');
      makeRequestSpy.mockResolvedValueOnce(response);

      const error = await expectRejection(
        requestAPI('biglakeCatalogs'),
        ServerConnection.ResponseError
      );

      expect(error.message).toBe('');
      expect(error.response).toBe(response);
    });

    it('throws a generic ServerConnection.ResponseError when the JSON error body is null', async () => {
      const response = mockResponse(500, 'null', 'Internal Server Error');
      makeRequestSpy.mockResolvedValueOnce(response);

      const error = await expectRejection(
        requestAPI('biglakeCatalogs'),
        ServerConnection.ResponseError
      );

      expect(error.message).toBe('Invalid response: 500 Internal Server Error');
      expect(error.response).toBe(response);
      expect(consoleLogSpy).not.toHaveBeenCalled();
    });

    it('throws a generic ServerConnection.ResponseError when data.error has no message', async () => {
      const response = mockResponse(
        404,
        JSON.stringify({ error: { code: 404 } }),
        'Not Found'
      );
      makeRequestSpy.mockResolvedValueOnce(response);

      const error = await expectRejection(
        requestAPI('biglakeCatalogs'),
        ServerConnection.ResponseError
      );

      expect(error.message).toBe('Invalid response: 404 Not Found');
      expect(error.response).toBe(response);
    });

    it('throws a generic ServerConnection.ResponseError when the JSON error body is an empty object', async () => {
      const response = mockResponse(500, '{}', 'Internal Server Error');
      makeRequestSpy.mockResolvedValueOnce(response);

      const error = await expectRejection(
        requestAPI('biglakeCatalogs'),
        ServerConnection.ResponseError
      );

      expect(error.message).toBe('Invalid response: 500 Internal Server Error');
      expect(error.response).toBe(response);
    });

    it('throws a generic ServerConnection.ResponseError without logging when the error body is empty', async () => {
      const response = mockResponse(503, '', 'Service Unavailable');
      makeRequestSpy.mockResolvedValueOnce(response);

      const error = await expectRejection(
        requestAPI('biglakeCatalogs'),
        ServerConnection.ResponseError
      );

      expect(error.message).toBe('Invalid response: 503 Service Unavailable');
      expect(error.response).toBe(response);
      expect(consoleLogSpy).not.toHaveBeenCalled();
    });

    it('logs and throws a generic ServerConnection.ResponseError when the error body is not JSON', async () => {
      const response = mockResponse(
        502,
        '<html>Bad Gateway</html>',
        'Bad Gateway'
      );
      makeRequestSpy.mockResolvedValueOnce(response);

      const error = await expectRejection(
        requestAPI('biglakeCatalogs'),
        ServerConnection.ResponseError
      );

      expect(error.message).toBe('Invalid response: 502 Bad Gateway');
      expect(error.response).toBe(response);
      expect(consoleLogSpy).toHaveBeenCalledTimes(1);
      expect(consoleLogSpy).toHaveBeenCalledWith(
        'Not a JSON response body.',
        response
      );
    });
  });
});
