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

import * as fs from 'fs';
import * as path from 'path';
import {
  API_HEADER_BEARER,
  API_HEADER_CONTENT_TYPE,
  ARCHIVE_FILES_MESSAGE,
  ARGUMENTS_MESSAGE,
  ARTIFACT_REGISTERY,
  AUTO_SCALING_DEFAULT,
  BATCH_FIELDS_EXCLUDED,
  BatchStatus,
  BIGQUERY_API_URL,
  BIGQUERY_SERVICE_NAME,
  BOOLEAN_SELECT_OPTIONS,
  CLOUD_COMPOSER_API,
  ClusterStatus,
  CONTAINER_REGISTERY,
  CORE_RELATED_PROPERTIES,
  CREATE_BATCH_URL,
  CREATE_CLUSTER_URL,
  CUSTOM_CONTAINER_MESSAGE,
  CUSTOM_CONTAINER_MESSAGE_PART,
  CUSTOM_CONTAINERS,
  DATAPROC_ACCELERATED_MACHINE_TYPES,
  DATAPROC_CLUSTER_KEY,
  DATAPROC_CLUSTER_LABEL,
  DATAPROC_DEFAULT_ACCELERATOR,
  DATAPROC_LIGHTNING_ENGINE_PROPERTY,
  DATAPROC_SERVICE_NAME,
  DATAPROC_STANDARD_MACHINE_TYPES,
  DATAPROC_TIER_DOC,
  DATAPROC_TIER_PROPERTY,
  DCU_HOURS,
  DEFAULT_ACCELERATED_EXECUTOR_TYPE,
  DEFAULT_GENERAL_EXECUTOR_TYPE,
  DEFAULT_HDD_DISK_SIZE,
  DEFAULT_LABEL_DETAIL,
  DEFAULT_PUBLIC_PROJECT_ID,
  DEFAULT_SSD_DISK_SIZE,
  DEFAULT_STANDARD_TIER_EXECUTOR_TYPE,
  DIFFERENT_DRIVER_CHECKBOX_DESC,
  DIFFERENT_DRIVER_CHECKBOX_LABEL,
  DISK_HELPER_TEXT_ACCELERATED,
  DISK_HELPER_TEXT_DEFAULT,
  DISK_HELPER_TEXT_STANDARD_TIER,
  DISK_RELATED_PROPERTIES,
  DISK_TIER_HDD,
  DISK_TIER_OPTIONS,
  DISK_TIER_SSD,
  DRIVER_CONFIG_SECTION_SUBTITLE,
  DRIVER_CONFIG_SECTION_TITLE,
  EXECUTOR_ACCELERATED_SHAPES_SUBHEADING,
  EXECUTOR_CATEGORY_ACCELERATED_SUB1,
  EXECUTOR_CATEGORY_ACCELERATED_SUB2,
  EXECUTOR_CATEGORY_ACCELERATED_SUB3,
  EXECUTOR_CATEGORY_ACCELERATED_TITLE,
  EXECUTOR_CATEGORY_GENERAL_SUB1,
  EXECUTOR_CATEGORY_GENERAL_SUB2,
  EXECUTOR_CATEGORY_GENERAL_TITLE,
  EXECUTOR_CONFIG_SECTION_SUBTITLE,
  EXECUTOR_CONFIG_SECTION_TITLE,
  EXECUTOR_DRIVER_DRAWER_SUBTITLE,
  EXECUTOR_DRIVER_DRAWER_TITLE,
  EXECUTOR_ONLY_SUBTITLE,
  EXECUTOR_RELATED_PROPERTIES,
  EXECUTOR_SHAPES_SUBHEADING,
  EXECUTOR_SHARED_SUBTITLE,
  FILES_MESSAGE,
  GB_MONTHS,
  gcpServiceUrls,
  GPU_DEFAULT,
  HDD_DISK_SIZES,
  HTTP_METHOD,
  JAR_FILE_MESSAGE,
  JOB_FIELDS_EXCLUDED,
  KEY_MESSAGE,
  LABEL_TEXT,
  LIGHTNING_ENGINE_CHECKBOX_DESC,
  LIGHTNING_ENGINE_CHECKBOX_LABEL,
  LIGHTNING_ENGINE_DOC,
  LightningEngineDisplayNameMap,
  LOGIN_ERROR_MESSAGE,
  LOGIN_STATE,
  MAIN_CLASS_MESSAGE,
  MAX_RESTART_MESSAGE,
  MAX_VCPUS_FOR_SINGLE_LOCAL_SSD,
  MEMORY_RELATED_PROPERTIES,
  META_STORE_DEFAULT,
  META_STORE_TYPES,
  METASTORE_LOADING_LABEL,
  METASTORE_MESSAGE,
  METASTORE_SERVICE_KEY,
  METASTORE_SERVICE_LABEL,
  MIN_MULTI_LOCAL_SSD_DISK_SIZE,
  MONTH_NAMES,
  NETWORK_KEY,
  NETWORK_LABEL,
  NETWORK_TAG_MESSAGE,
  NETWORK_TAGS_KEY,
  NETWORK_TAGS_LABEL,
  NOTEBOOK_TEMPLATES_LIST_URL,
  PAGE_SIZE,
  PLUGIN_ID,
  PLUGIN_NAME,
  POLLING_IMPORT_ERROR,
  POLLING_TIME_LIMIT,
  PYSPARK,
  QUERY_DATABASE,
  QUERY_FILE_MESSAGE,
  QUERY_TABLE,
  RESOURCE_ALLOCATION_DEFAULT,
  RESTART_JOB_URL,
  RUNTIME_PROFILE_INTRO_TEXT,
  scheduleMode,
  scheduleValueExpression,
  SECURITY_KEY,
  SELECT_FIELDS,
  SELECTABLE_SSD_DISK_SIZES,
  SELF_MANAGED_CLUSTER,
  SERVICE_ACCOUNT,
  SERVICE_ACCOUNT_KEY,
  SERVICE_ACCOUNT_LABEL,
  SETTINGS_COMMAND_ID,
  SETTINGS_WIDGET_TITLE,
  SHARED_VPC,
  SPARK,
  SPARK_AUTOSCALING_INFO_URL,
  SPARK_GPU_INFO_URL,
  SPARK_HISTORY_SERVER,
  SPARK_HISTORY_SERVER_KEY,
  SPARK_META_STORE_INFO_URL,
  SPARK_RESOURCE_ALLOCATION_INFO_URL,
  SPARKR,
  SPARKSQL,
  SSD_DISK_SIZES,
  STAGING_BUCKET_LEARN_MORE,
  STATUS_ACTIVE,
  STATUS_CANCELLED,
  STATUS_CREATING,
  STATUS_DELETING,
  STATUS_DONE,
  STATUS_ERROR,
  STATUS_FAIL,
  STATUS_PENDING,
  STATUS_PROVISIONING,
  STATUS_RUNNING,
  STATUS_SETUP_DONE,
  STATUS_STARTING,
  STATUS_STOPPED,
  STATUS_STOPPING,
  STATUS_SUCCESS,
  STATUS_TERMINATED,
  STATUS_TERMINATING,
  SUBNETWORK_KEY,
  SUBNETWORK_LABEL,
  TIER_PREMIUM_DESC,
  TIER_PREMIUM_TITLE,
  TIER_SECTION_SUBTITLE,
  TIER_SECTION_TITLE,
  TIER_SELECT_OPTIONS,
  TIER_STANDARD_DESC,
  TIER_STANDARD_INFO_BANNER,
  TIER_STANDARD_TITLE,
  TierDisplayNameMap,
  TITLE_LAUNCHER_CATEGORY,
  USER_INFO_URL,
  VERSION_DETAIL,
  VIEW_LOGS_BATCH_URL,
  VIEW_LOGS_CLUSTER_URL,
  VIEW_LOGS_SESSION_URL,
  VIEW_LOGS_URL
} from './const';

jest.mock('../handler/handler', () => ({
  ...jest.requireActual('../handler/handler'),
  requestAPI: jest.fn().mockResolvedValue({
    dataproc_url: 'https://dataproc.googleapis.com/',
    compute_url: 'https://compute.googleapis.com/compute/v1',
    metastore_url: 'https://metastore.googleapis.com/',
    cloudkms_url: 'https://cloudkms.googleapis.com/',
    cloudresourcemanager_url: 'https://cloudresourcemanager.googleapis.com/',
    datacatalog_url: 'https://datacatalog.googleapis.com/',
    storage_url: 'https://storage.googleapis.com/storage/v1/'
  })
}));

interface IGcpUrlResponseFixture {
  dataproc_url: string;
  compute_url: string;
  metastore_url: string;
  cloudkms_url: string;
  cloudresourcemanager_url: string;
  datacatalog_url: string;
  storage_url: string;
}

type TGcpServiceUrls = Awaited<typeof gcpServiceUrls>;

const DEFAULT_GCP_URL_RESPONSE: IGcpUrlResponseFixture = {
  dataproc_url: 'https://dataproc.googleapis.com/',
  compute_url: 'https://compute.googleapis.com/compute/v1',
  metastore_url: 'https://metastore.googleapis.com/',
  cloudkms_url: 'https://cloudkms.googleapis.com/',
  cloudresourcemanager_url: 'https://cloudresourcemanager.googleapis.com/',
  datacatalog_url: 'https://datacatalog.googleapis.com/',
  storage_url: 'https://storage.googleapis.com/storage/v1/'
};

const PACKAGE_JSON = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../../package.json'), 'utf8')
) as { name: string; version: string };

const extractPropertyNames = (entries: string[]): string[] =>
  entries.map(entry => entry.split(':')[0]);

const parseGiB = (size: string): number => {
  const match = size.match(/^(\d+) GiB$/);
  if (!match) {
    throw new Error(`Expected disk size in GiB format, received "${size}"`);
  }
  return Number(match[1]);
};

const loadFreshGcpServiceUrls = async (
  mockRequestAPI: jest.Mock
): Promise<TGcpServiceUrls> => {
  jest.resetModules();
  jest.doMock('../handler/handler', () => ({
    ...jest.requireActual('../handler/handler'),
    requestAPI: mockRequestAPI
  }));
  const freshConst = await import('./const');
  return freshConst.gcpServiceUrls;
};

describe('src/utils/const', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('package and plugin metadata', () => {
    it('exports VERSION_DETAIL matching package.json version', () => {
      expect(VERSION_DETAIL).toBe(PACKAGE_JSON.version);
      expect(typeof VERSION_DETAIL).toBe('string');
      expect(VERSION_DETAIL.length).toBeGreaterThan(0);
    });

    it('exports PLUGIN_NAME matching package.json name', () => {
      expect(PLUGIN_NAME).toBe(PACKAGE_JSON.name);
      expect(PLUGIN_NAME).toBe('dataproc_jupyter_plugin');
    });

    it('exports PLUGIN_ID scoped to PLUGIN_NAME', () => {
      expect(PLUGIN_ID).toBe('dataproc_jupyter_plugin:plugin');
      expect(PLUGIN_ID).toBe(`${PLUGIN_NAME}:plugin`);
    });

    it('exports launcher category, Spark History Server title, and default label detail', () => {
      expect(TITLE_LAUNCHER_CATEGORY).toBe('Google Cloud Resources');
      expect(SPARK_HISTORY_SERVER).toBe('Spark History Server');
      expect(DEFAULT_LABEL_DETAIL).toBe('client:bigquery-jupyter-plugin');
    });

    it('exports GCP service names and default BigQuery public project ID', () => {
      expect(DATAPROC_SERVICE_NAME).toBe('dataproc');
      expect(BIGQUERY_SERVICE_NAME).toBe('bigquery');
      expect(DEFAULT_PUBLIC_PROJECT_ID).toBe('bigquery-public-data');
    });

    it('exports Google Cloud Settings widget title and command ID', () => {
      expect(SETTINGS_WIDGET_TITLE).toBe('Config Setup');
      expect(SETTINGS_COMMAND_ID).toBe('cloud-dataproc-settings:configure');
    });
  });

  describe('gcpServiceUrls', () => {
    afterEach(() => {
      jest.resetModules();
    });

    it('exports a promise that resolves to the expected endpoint map on initial import', async () => {
      await expect(gcpServiceUrls).resolves.toEqual({
        DATAPROC: 'https://dataproc.googleapis.com/v1',
        COMPUTE: 'https://compute.googleapis.com/compute/v1',
        METASTORE: 'https://metastore.googleapis.com/v1',
        CLOUD_KMS: 'https://cloudkms.googleapis.com/v1',
        CLOUD_RESOURCE_MANAGER:
          'https://cloudresourcemanager.googleapis.com/v1/projects',
        REGION_URL: 'https://compute.googleapis.com/compute/v1/projects',
        CATALOG: 'https://datacatalog.googleapis.com/v1/catalog:search',
        COLUMN: 'https://datacatalog.googleapis.com/v1/',
        STORAGE: 'https://storage.googleapis.com/storage/v1/',
        STORAGE_UPLOAD: 'https://storage.googleapis.com/upload/storage/v1/'
      });
    });

    it('calls requestAPI once with getGcpServiceUrls when the module loads', async () => {
      const mockRequestAPI = jest
        .fn()
        .mockResolvedValue(DEFAULT_GCP_URL_RESPONSE);

      await loadFreshGcpServiceUrls(mockRequestAPI);

      expect(mockRequestAPI).toHaveBeenCalledTimes(1);
      expect(mockRequestAPI).toHaveBeenCalledWith('getGcpServiceUrls');
    });

    it('derives all 10 service URLs from standard production URL defaults', async () => {
      const mockRequestAPI = jest
        .fn()
        .mockResolvedValue(DEFAULT_GCP_URL_RESPONSE);

      const urls = await loadFreshGcpServiceUrls(mockRequestAPI);

      expect(Object.keys(urls)).toEqual([
        'DATAPROC',
        'COMPUTE',
        'METASTORE',
        'CLOUD_KMS',
        'CLOUD_RESOURCE_MANAGER',
        'REGION_URL',
        'CATALOG',
        'COLUMN',
        'STORAGE',
        'STORAGE_UPLOAD'
      ]);
      expect(urls).toEqual({
        DATAPROC: 'https://dataproc.googleapis.com/v1',
        COMPUTE: 'https://compute.googleapis.com/compute/v1',
        METASTORE: 'https://metastore.googleapis.com/v1',
        CLOUD_KMS: 'https://cloudkms.googleapis.com/v1',
        CLOUD_RESOURCE_MANAGER:
          'https://cloudresourcemanager.googleapis.com/v1/projects',
        REGION_URL: 'https://compute.googleapis.com/compute/v1/projects',
        CATALOG: 'https://datacatalog.googleapis.com/v1/catalog:search',
        COLUMN: 'https://datacatalog.googleapis.com/v1/',
        STORAGE: 'https://storage.googleapis.com/storage/v1/',
        STORAGE_UPLOAD: 'https://storage.googleapis.com/upload/storage/v1/'
      });
    });

    it('appends storage/v1/ when storage_url has only a root slash pathname', async () => {
      const mockRequestAPI = jest.fn().mockResolvedValue({
        ...DEFAULT_GCP_URL_RESPONSE,
        storage_url: 'https://storage.googleapis.com/'
      });

      const urls = await loadFreshGcpServiceUrls(mockRequestAPI);

      expect(urls.STORAGE).toBe('https://storage.googleapis.com/storage/v1/');
      expect(urls.STORAGE_UPLOAD).toBe(
        'https://storage.googleapis.com/upload/storage/v1/'
      );
    });

    it('appends storage/v1/ when storage_url omits the trailing slash', async () => {
      const mockRequestAPI = jest.fn().mockResolvedValue({
        ...DEFAULT_GCP_URL_RESPONSE,
        storage_url: 'https://storage.googleapis.com'
      });

      const urls = await loadFreshGcpServiceUrls(mockRequestAPI);

      expect(urls.STORAGE).toBe('https://storage.googleapis.com/storage/v1/');
      expect(urls.STORAGE_UPLOAD).toBe(
        'https://storage.googleapis.com/upload/storage/v1/'
      );
    });

    it('preserves a custom non-root pathname on STORAGE while rewriting STORAGE_UPLOAD', async () => {
      const mockRequestAPI = jest.fn().mockResolvedValue({
        ...DEFAULT_GCP_URL_RESPONSE,
        storage_url: 'https://storage.example.com/custom/storage/v2/'
      });

      const urls = await loadFreshGcpServiceUrls(mockRequestAPI);

      expect(urls.STORAGE).toBe(
        'https://storage.example.com/custom/storage/v2/'
      );
      expect(urls.STORAGE_UPLOAD).toBe(
        'https://storage.example.com/upload/storage/v1/'
      );
    });

    it('preserves custom port and query parameters when normalizing storage URLs', async () => {
      const mockRequestAPI = jest.fn().mockResolvedValue({
        ...DEFAULT_GCP_URL_RESPONSE,
        storage_url: 'https://storage.internal.example:8443/?universe=custom'
      });

      const urls = await loadFreshGcpServiceUrls(mockRequestAPI);

      expect(urls.STORAGE).toBe(
        'https://storage.internal.example:8443/storage/v1/?universe=custom'
      );
      expect(urls.STORAGE_UPLOAD).toBe(
        'https://storage.internal.example:8443/upload/storage/v1/?universe=custom'
      );
    });

    it('applies overridden endpoints across all derived GCP service URLs', async () => {
      const mockRequestAPI = jest.fn().mockResolvedValue({
        dataproc_url: 'https://dataproc.universe.example/',
        compute_url: 'https://compute.universe.example/compute/v1',
        metastore_url: 'https://metastore.universe.example/',
        cloudkms_url: 'https://cloudkms.universe.example/',
        cloudresourcemanager_url:
          'https://cloudresourcemanager.universe.example/',
        datacatalog_url: 'https://datacatalog.universe.example/',
        storage_url: 'https://storage.universe.example/'
      });

      const urls = await loadFreshGcpServiceUrls(mockRequestAPI);

      expect(urls).toEqual({
        DATAPROC: 'https://dataproc.universe.example/v1',
        COMPUTE: 'https://compute.universe.example/compute/v1',
        METASTORE: 'https://metastore.universe.example/v1',
        CLOUD_KMS: 'https://cloudkms.universe.example/v1',
        CLOUD_RESOURCE_MANAGER:
          'https://cloudresourcemanager.universe.example/v1/projects',
        REGION_URL: 'https://compute.universe.example/compute/v1/projects',
        CATALOG: 'https://datacatalog.universe.example/v1/catalog:search',
        COLUMN: 'https://datacatalog.universe.example/v1/',
        STORAGE: 'https://storage.universe.example/storage/v1/',
        STORAGE_UPLOAD: 'https://storage.universe.example/upload/storage/v1/'
      });
    });

    it('propagates rejection when requestAPI fails to fetch service URLs', async () => {
      const fetchError = new Error('Unable to fetch GCP service URLs');
      const mockRequestAPI = jest.fn().mockRejectedValue(fetchError);

      await expect(loadFreshGcpServiceUrls(mockRequestAPI)).rejects.toBe(
        fetchError
      );
    });

    it('rejects with an Invalid URL TypeError when storage_url is malformed', async () => {
      const mockRequestAPI = jest.fn().mockResolvedValue({
        ...DEFAULT_GCP_URL_RESPONSE,
        storage_url: 'not-a-valid-url'
      });

      await expect(
        loadFreshGcpServiceUrls(mockRequestAPI)
      ).rejects.toMatchObject({
        name: 'TypeError',
        message: expect.stringContaining('Invalid URL')
      });
    });

    it('rejects with an Invalid URL TypeError when storage_url is an empty string', async () => {
      const mockRequestAPI = jest.fn().mockResolvedValue({
        ...DEFAULT_GCP_URL_RESPONSE,
        storage_url: ''
      });

      await expect(
        loadFreshGcpServiceUrls(mockRequestAPI)
      ).rejects.toMatchObject({
        name: 'TypeError',
        message: expect.stringContaining('Invalid URL')
      });
    });
  });

  describe('console, logging, documentation, and API URLs', () => {
    it('exports Google Cloud Console workflow and registry URLs', () => {
      expect(CREATE_CLUSTER_URL).toBe(
        'https://console.cloud.google.com/dataproc/clusters'
      );
      expect(CREATE_BATCH_URL).toBe(
        'https://console.cloud.google.com/dataproc/batches/create'
      );
      expect(VIEW_LOGS_URL).toBe('https://console.cloud.google.com/logs');
      expect(SECURITY_KEY).toBe(
        'https://console.cloud.google.com/security/kms/keyrings'
      );
      expect(CONTAINER_REGISTERY).toBe('https://console.cloud.google.com/gcr');
      expect(ARTIFACT_REGISTERY).toBe(
        'https://console.cloud.google.com/artifacts'
      );
    });

    it('exports Cloud Logging query URLs for clusters, sessions, and batches', () => {
      expect(VIEW_LOGS_CLUSTER_URL).toBe(
        'https://console.cloud.google.com/logs/query;query=resource.type="cloud_dataproc_cluster" resource.labels.cluster_name='
      );
      expect(VIEW_LOGS_SESSION_URL).toBe(
        'https://console.cloud.google.com/logs/query;query=resource.type="cloud_dataproc_session"'
      );
      expect(VIEW_LOGS_BATCH_URL).toBe(
        'https://console.cloud.google.com/logs/query;query=resource.type="cloud_dataproc_batch"'
      );
    });

    it('exports Google Cloud documentation URLs for Dataproc, IAM, VPC, and storage', () => {
      expect(RESTART_JOB_URL).toBe(
        'https://cloud.google.com/dataproc/docs/concepts/jobs/restartable-jobs'
      );
      expect(SELF_MANAGED_CLUSTER).toBe(
        'https://cloud.google.com/dataproc-metastore/docs/attach-dataproc'
      );
      expect(DATAPROC_TIER_DOC).toBe(
        'https://docs.cloud.google.com/managed-spark/docs/tiers'
      );
      expect(LIGHTNING_ENGINE_DOC).toBe(
        'https://cloud.google.com/dataproc-serverless/docs/guides/lightning-engine'
      );
      expect(SERVICE_ACCOUNT).toBe(
        'https://cloud.google.com/compute/docs/access/service-accounts'
      );
      expect(STAGING_BUCKET_LEARN_MORE).toBe(
        'https://cloud.google.com/storage/docs/buckets#naming'
      );
      expect(CUSTOM_CONTAINERS).toBe(
        'https://cloud.google.com/dataproc-serverless/docs/guides/custom-containers'
      );
      expect(SHARED_VPC).toBe('https://cloud.google.com/vpc/docs/shared-vpc');
    });

    it('exports Spark Serverless documentation URLs', () => {
      expect(SPARK_RESOURCE_ALLOCATION_INFO_URL).toBe(
        'https://cloud.google.com/dataproc-serverless/docs/concepts/properties'
      );
      expect(SPARK_AUTOSCALING_INFO_URL).toBe(
        'https://cloud.google.com/dataproc-serverless/docs/concepts/autoscaling#spark_dynamic_allocation_properties'
      );
      expect(SPARK_GPU_INFO_URL).toBe(
        'https://cloud.google.com/dataproc-serverless/docs/guides/gpus-serverless'
      );
      expect(SPARK_META_STORE_INFO_URL).toBe(
        'https://cloud.google.com/bigquery/docs/blms-use-dataproc#interactive-spark'
      );
    });

    it('exports OAuth, notebook template catalog, Composer, and BigQuery API URLs', () => {
      expect(USER_INFO_URL).toBe(
        'https://www.googleapis.com/oauth2/v2/userinfo'
      );
      expect(NOTEBOOK_TEMPLATES_LIST_URL).toBe(
        'https://api.github.com/repos/GoogleCloudPlatform/ai-ml-recipes/contents/.ci/index.json'
      );
      expect(CLOUD_COMPOSER_API).toBe(
        'https://console.developers.google.com/apis/api/composer.googleapis.com'
      );
      expect(BIGQUERY_API_URL).toBe(
        'https://console.cloud.google.com/apis/library/bigquery.googleapis.com'
      );
    });

    it('ensures every static URL constant parses as a valid HTTPS URL', () => {
      const allUrls = [
        CREATE_CLUSTER_URL,
        CREATE_BATCH_URL,
        VIEW_LOGS_URL,
        USER_INFO_URL,
        VIEW_LOGS_CLUSTER_URL,
        VIEW_LOGS_SESSION_URL,
        VIEW_LOGS_BATCH_URL,
        RESTART_JOB_URL,
        SELF_MANAGED_CLUSTER,
        DATAPROC_TIER_DOC,
        LIGHTNING_ENGINE_DOC,
        SECURITY_KEY,
        SERVICE_ACCOUNT,
        STAGING_BUCKET_LEARN_MORE,
        CUSTOM_CONTAINERS,
        SHARED_VPC,
        CONTAINER_REGISTERY,
        ARTIFACT_REGISTERY,
        NOTEBOOK_TEMPLATES_LIST_URL,
        SPARK_RESOURCE_ALLOCATION_INFO_URL,
        SPARK_AUTOSCALING_INFO_URL,
        SPARK_GPU_INFO_URL,
        SPARK_META_STORE_INFO_URL,
        CLOUD_COMPOSER_API,
        BIGQUERY_API_URL
      ];

      allUrls.forEach(rawUrl => {
        const parsed = new URL(rawUrl);
        expect(parsed.protocol).toBe('https:');
        expect(parsed.hostname.length).toBeGreaterThan(0);
      });
    });
  });

  describe('HTTP, authentication, polling, scheduling, and numeric configuration', () => {
    it('exports HTTP_METHOD enum with exact GET and POST values', () => {
      expect(HTTP_METHOD).toEqual({
        GET: 'GET',
        POST: 'POST'
      });
      expect(Object.keys(HTTP_METHOD)).toEqual(['GET', 'POST']);
    });

    it('exports API_HEADER_CONTENT_TYPE as application/json', () => {
      expect(API_HEADER_CONTENT_TYPE).toBe('application/json');
    });

    it('exports API_HEADER_BEARER with a trailing space for token concatenation', () => {
      expect(API_HEADER_BEARER).toBe('Bearer ');
      expect(`${API_HEADER_BEARER}token-123`).toBe('Bearer token-123');
    });

    it('exports LOGIN_STATE as string 1', () => {
      expect(LOGIN_STATE).toBe('1');
    });

    it('exports polling intervals in milliseconds', () => {
      expect(POLLING_TIME_LIMIT).toBe(10000);
      expect(POLLING_IMPORT_ERROR).toBe(30000);
    });

    it('sets import error polling interval strictly higher than standard polling interval', () => {
      expect(POLLING_IMPORT_ERROR).toBeGreaterThan(POLLING_TIME_LIMIT);
    });

    it('exports DCU_HOURS, GB_MONTHS, and PAGE_SIZE numeric constants', () => {
      expect(DCU_HOURS).toBe(3600000);
      expect(GB_MONTHS).toBe(2592000);
      expect(PAGE_SIZE).toBe(50);
    });

    it('exports scheduleValueExpression as a 5-field weekday cron expression', () => {
      expect(scheduleValueExpression).toBe('30 17 * * 1-5');
      expect(scheduleValueExpression.split(' ')).toHaveLength(5);
    });

    it('accepts runNow and runSchedule for the scheduleMode union type', () => {
      const modes: scheduleMode[] = ['runNow', 'runSchedule'];

      expect(modes).toEqual(['runNow', 'runSchedule']);
    });
  });

  describe('status enums and status constants', () => {
    it('exports ClusterStatus enum with RUNNING, STOPPED, and ACTIVE members', () => {
      expect(ClusterStatus).toEqual({
        STATUS_RUNNING: 'RUNNING',
        STATUS_STOPPED: 'STOPPED',
        STATUS_ACTIVE: 'ACTIVE'
      });
    });

    it('exports BatchStatus enum with PENDING member', () => {
      expect(BatchStatus).toEqual({
        STATUS_PENDING: 'PENDING'
      });
    });

    it('exports all resource lifecycle status string constants', () => {
      expect(STATUS_RUNNING).toBe('RUNNING');
      expect(STATUS_ERROR).toBe('ERROR');
      expect(STATUS_DONE).toBe('DONE');
      expect(STATUS_CANCELLED).toBe('CANCELLED');
      expect(STATUS_SUCCESS).toBe('SUCCEEDED');
      expect(STATUS_FAIL).toBe('FAILED');
      expect(STATUS_STOPPED).toBe('STOPPED');
      expect(STATUS_STARTING).toBe('STARTING');
      expect(STATUS_STOPPING).toBe('STOPPING');
      expect(STATUS_DELETING).toBe('DELETING');
      expect(STATUS_SETUP_DONE).toBe('SETUP_DONE');
      expect(STATUS_CREATING).toBe('CREATING');
      expect(STATUS_PENDING).toBe('PENDING');
      expect(STATUS_PROVISIONING).toBe('Provisioning');
      expect(STATUS_ACTIVE).toBe('ACTIVE');
      expect(STATUS_TERMINATED).toBe('TERMINATED');
      expect(STATUS_TERMINATING).toBe('TERMINATING');
    });

    it('keeps ClusterStatus and BatchStatus enum values consistent with status string constants', () => {
      expect(ClusterStatus.STATUS_RUNNING).toBe(STATUS_RUNNING);
      expect(ClusterStatus.STATUS_STOPPED).toBe(STATUS_STOPPED);
      expect(ClusterStatus.STATUS_ACTIVE).toBe(STATUS_ACTIVE);
      expect(BatchStatus.STATUS_PENDING).toBe(STATUS_PENDING);
    });

    it('defines unique non-empty values for every status string constant', () => {
      const statuses = [
        STATUS_RUNNING,
        STATUS_ERROR,
        STATUS_DONE,
        STATUS_CANCELLED,
        STATUS_SUCCESS,
        STATUS_FAIL,
        STATUS_STOPPED,
        STATUS_STARTING,
        STATUS_STOPPING,
        STATUS_DELETING,
        STATUS_SETUP_DONE,
        STATUS_CREATING,
        STATUS_PENDING,
        STATUS_PROVISIONING,
        STATUS_ACTIVE,
        STATUS_TERMINATED,
        STATUS_TERMINATING
      ];

      expect(new Set(statuses).size).toBe(statuses.length);
      statuses.forEach(status => {
        expect(status.trim().length).toBeGreaterThan(0);
      });
    });
  });

  describe('resource keys, labels, queries, job types, and calendar constants', () => {
    it('exports resource configuration keys and corresponding UI labels', () => {
      expect(LABEL_TEXT).toBe('labels');
      expect(SERVICE_ACCOUNT_KEY).toBe('serviceAccount');
      expect(SERVICE_ACCOUNT_LABEL).toBe('Service account');
      expect(NETWORK_KEY).toBe('networkUri');
      expect(NETWORK_LABEL).toBe('Network');
      expect(SUBNETWORK_KEY).toBe('subnetworkUri');
      expect(SUBNETWORK_LABEL).toBe('Sub network');
      expect(NETWORK_TAGS_KEY).toBe('networkTags');
      expect(NETWORK_TAGS_LABEL).toBe('Network tags');
      expect(METASTORE_SERVICE_KEY).toBe('metastoreService');
      expect(METASTORE_SERVICE_LABEL).toBe('Metastore service');
      expect(DATAPROC_CLUSTER_KEY).toBe('dataprocCluster');
      expect(DATAPROC_CLUSTER_LABEL).toBe('Dataproc cluster');
      expect(SPARK_HISTORY_SERVER_KEY).toBe('sparkHistoryServerConfig');
    });

    it('exports Data Catalog metastore search query prefixes for tables and databases', () => {
      expect(QUERY_TABLE).toBe(
        'system=dataproc_metastore AND type=TABLE parent='
      );
      expect(QUERY_DATABASE).toBe(
        'system=dataproc_metastore AND type=DATABASE parent='
      );
    });

    it('exports MONTH_NAMES with all 12 three-letter month abbreviations in order', () => {
      expect(MONTH_NAMES).toEqual([
        'Jan',
        'Feb',
        'Mar',
        'Apr',
        'May',
        'Jun',
        'Jul',
        'Aug',
        'Sep',
        'Oct',
        'Nov',
        'Dec'
      ]);
      expect(MONTH_NAMES).toHaveLength(12);
      expect(new Set(MONTH_NAMES).size).toBe(12);
    });

    it('exports Spark job type display identifiers', () => {
      expect(SPARK).toBe('Spark');
      expect(SPARKSQL).toBe('SparkSQL');
      expect(SPARKR).toBe('SparkR');
      expect(PYSPARK).toBe('PySpark');
    });

    it('exports JOB_FIELDS_EXCLUDED and BATCH_FIELDS_EXCLUDED', () => {
      expect(JOB_FIELDS_EXCLUDED).toEqual(['queryList', 'properties', 'args']);
      expect(BATCH_FIELDS_EXCLUDED).toEqual(['queryList', 'properties']);
    });

    it('keeps BATCH_FIELDS_EXCLUDED as a subset of JOB_FIELDS_EXCLUDED', () => {
      BATCH_FIELDS_EXCLUDED.forEach(field => {
        expect(JOB_FIELDS_EXCLUDED).toContain(field);
      });
    });
  });

  describe('Spark property defaults, property categories, select options, and display maps', () => {
    it('exports RESOURCE_ALLOCATION_DEFAULT with expected driver and executor properties', () => {
      expect(RESOURCE_ALLOCATION_DEFAULT).toEqual([
        'spark.driver.cores:4',
        'spark.driver.memory:12200m',
        'spark.driver.memoryOverhead:1220m',
        'spark.dataproc.driver.disk.size:400g',
        'spark.dataproc.driver.disk.tier:standard',
        'spark.executor.cores:4',
        'spark.executor.memory:12200m',
        'spark.executor.memoryOverhead:1220m',
        'spark.dataproc.executor.disk.size:400g',
        'spark.dataproc.executor.disk.tier:standard',
        'spark.executor.instances:2'
      ]);
    });

    it('exports AUTO_SCALING_DEFAULT with expected dynamic allocation properties', () => {
      expect(AUTO_SCALING_DEFAULT).toEqual([
        'spark.dynamicAllocation.enabled:true',
        'spark.dynamicAllocation.initialExecutors:2',
        'spark.dynamicAllocation.minExecutors:2',
        'spark.dynamicAllocation.maxExecutors:1000',
        'spark.dynamicAllocation.executorAllocationRatio:0.3',
        'spark.reducer.fetchMigratedShuffle.enabled:false'
      ]);
    });

    it('exports META_STORE_DEFAULT with BigLake Iceberg catalog defaults', () => {
      expect(META_STORE_DEFAULT).toEqual([
        'spark.sql.catalog.biglake:org.apache.iceberg.spark.SparkCatalog',
        'spark.sql.catalog.biglake.type:hadoop',
        'spark.sql.catalog.biglake.warehouse:'
      ]);
    });

    it('exports META_STORE_TYPES with none, biglake, and dataproc options', () => {
      expect(META_STORE_TYPES).toEqual([
        { value: 'none', label: 'No Metastore' },
        { value: 'biglake', label: 'Biglake Metastore' },
        { value: 'dataproc', label: 'Dataproc Metastore' }
      ]);
    });

    it('exports GPU_DEFAULT configured with RAPIDS settings and DATAPROC_DEFAULT_ACCELERATOR', () => {
      expect(GPU_DEFAULT).toEqual([
        'spark.dataproc.driverEnv.LANG:C.UTF-8',
        'spark.executorEnv.LANG:C.UTF-8',
        'spark.dataproc.executor.compute.tier:premium',
        'spark.dataproc.executor.resource.accelerator.type:l4',
        'spark.plugins:com.nvidia.spark.SQLPlugin',
        'spark.task.resource.gpu.amount',
        'spark.shuffle.manager:com.nvidia.spark.rapids.RapidsShuffleManager'
      ]);
      expect(GPU_DEFAULT).toContain(
        `spark.dataproc.executor.resource.accelerator.type:${DATAPROC_DEFAULT_ACCELERATOR}`
      );
    });

    it('exports Dataproc tier, Lightning Engine, and default accelerator identifiers', () => {
      expect(DATAPROC_TIER_PROPERTY).toBe('dataproc.tier');
      expect(DATAPROC_LIGHTNING_ENGINE_PROPERTY).toBe('spark.dataproc.engine');
      expect(DATAPROC_DEFAULT_ACCELERATOR).toBe('l4');
    });

    it('exports SELECT_FIELDS with disk tier and boolean autoscaling property keys', () => {
      expect(SELECT_FIELDS).toEqual([
        'spark.dataproc.driver.disk.tier',
        'spark.dataproc.executor.disk.tier',
        'spark.dynamicAllocation.enabled',
        'spark.reducer.fetchMigratedShuffle.enabled'
      ]);
    });

    it('exports MEMORY_RELATED_PROPERTIES with driver and executor memory keys', () => {
      expect(MEMORY_RELATED_PROPERTIES).toEqual([
        'spark.driver.memory',
        'spark.driver.memoryOverhead',
        'spark.executor.memory',
        'spark.executor.memoryOverhead'
      ]);
    });

    it('exports DISK_RELATED_PROPERTIES with driver and executor disk size keys', () => {
      expect(DISK_RELATED_PROPERTIES).toEqual([
        'spark.dataproc.driver.disk.size',
        'spark.dataproc.executor.disk.size'
      ]);
    });

    it('exports CORE_RELATED_PROPERTIES with driver and executor core keys', () => {
      expect(CORE_RELATED_PROPERTIES).toEqual([
        'spark.driver.cores',
        'spark.executor.cores'
      ]);
    });

    it('exports EXECUTOR_RELATED_PROPERTIES with executor instance and max executor keys', () => {
      expect(EXECUTOR_RELATED_PROPERTIES).toEqual([
        'spark.executor.instances',
        'spark.dynamicAllocation.maxExecutors'
      ]);
    });

    it('keeps Spark property category lists mutually disjoint', () => {
      const combined = [
        ...SELECT_FIELDS,
        ...MEMORY_RELATED_PROPERTIES,
        ...DISK_RELATED_PROPERTIES,
        ...CORE_RELATED_PROPERTIES,
        ...EXECUTOR_RELATED_PROPERTIES
      ];

      expect(new Set(combined).size).toBe(combined.length);
    });

    it('includes every memory, disk, and core property in RESOURCE_ALLOCATION_DEFAULT', () => {
      const resourceKeys = new Set(
        extractPropertyNames(RESOURCE_ALLOCATION_DEFAULT)
      );

      [
        ...MEMORY_RELATED_PROPERTIES,
        ...DISK_RELATED_PROPERTIES,
        ...CORE_RELATED_PROPERTIES
      ].forEach(property => {
        expect(resourceKeys.has(property)).toBe(true);
      });
    });

    it('includes every select and executor property in RESOURCE_ALLOCATION_DEFAULT or AUTO_SCALING_DEFAULT', () => {
      const knownDefaultKeys = new Set([
        ...extractPropertyNames(RESOURCE_ALLOCATION_DEFAULT),
        ...extractPropertyNames(AUTO_SCALING_DEFAULT)
      ]);

      [...SELECT_FIELDS, ...EXECUTOR_RELATED_PROPERTIES].forEach(property => {
        expect(knownDefaultKeys.has(property)).toBe(true);
      });
    });

    it('exports BOOLEAN_SELECT_OPTIONS with true and false select entries', () => {
      expect(BOOLEAN_SELECT_OPTIONS).toEqual([
        { key: 'true', value: 'true', text: 'true' },
        { key: 'false', value: 'false', text: 'false' }
      ]);
    });

    it('exports TIER_SELECT_OPTIONS with standard and premium select entries', () => {
      expect(TIER_SELECT_OPTIONS).toEqual([
        { key: 'standard', value: 'standard', text: 'standard' },
        { key: 'premium', value: 'premium', text: 'premium' }
      ]);
    });

    it('maps Lightning Engine identifiers to display names in LightningEngineDisplayNameMap', () => {
      expect(LightningEngineDisplayNameMap).toBeInstanceOf(Map);
      expect(LightningEngineDisplayNameMap.size).toBe(2);
      expect(LightningEngineDisplayNameMap.get('default')).toBe('Default');
      expect(LightningEngineDisplayNameMap.get('lightningEngine')).toBe(
        'Lightning Engine'
      );
    });

    it('returns undefined for unmapped keys in LightningEngineDisplayNameMap', () => {
      expect(LightningEngineDisplayNameMap.get('unknown')).toBeUndefined();
    });

    it('maps tier identifiers to display names in TierDisplayNameMap', () => {
      expect(TierDisplayNameMap).toBeInstanceOf(Map);
      expect(TierDisplayNameMap.size).toBe(2);
      expect(TierDisplayNameMap.get('premium')).toBe('Premium');
      expect(TierDisplayNameMap.get('standard')).toBe('Standard');
    });

    it('covers every TIER_SELECT_OPTIONS value in TierDisplayNameMap', () => {
      TIER_SELECT_OPTIONS.forEach(option => {
        expect(TierDisplayNameMap.has(option.value)).toBe(true);
      });
    });
  });

  describe('Dataproc Serverless machine types and executor defaults', () => {
    it('exports default executor machine types for general, accelerated, and standard tiers', () => {
      expect(DEFAULT_GENERAL_EXECUTOR_TYPE).toBe('highmem-4');
      expect(DEFAULT_ACCELERATED_EXECUTOR_TYPE).toBe('l4-4');
      expect(DEFAULT_STANDARD_TIER_EXECUTOR_TYPE).toBe('standard-4');
    });

    it('exports DATAPROC_STANDARD_MACHINE_TYPES with all CPU machine definitions', () => {
      expect(DATAPROC_STANDARD_MACHINE_TYPES).toEqual([
        {
          name: 'standard-4',
          label: 'standard-4 (4 vCPU, 16 GB)',
          vCPUs: 4,
          memory: '16g',
          category: 'general'
        },
        {
          name: 'highmem-4',
          label: 'highmem-4 (4 vCPU, 32 GB)',
          vCPUs: 4,
          memory: '32g',
          category: 'general'
        },
        {
          name: 'standard-8',
          label: 'standard-8 (8 vCPU, 32 GB)',
          vCPUs: 8,
          memory: '32g',
          category: 'general'
        },
        {
          name: 'highmem-8',
          label: 'highmem-8 (8 vCPU, 64 GB)',
          vCPUs: 8,
          memory: '64g',
          category: 'general'
        },
        {
          name: 'standard-16',
          label: 'standard-16 (16 vCPU, 64 GB)',
          vCPUs: 16,
          memory: '64g',
          category: 'general'
        },
        {
          name: 'highmem-16',
          label: 'highmem-16 (16 vCPU, 128 GB)',
          vCPUs: 16,
          memory: '128g',
          category: 'general'
        }
      ]);
    });

    it('exports DATAPROC_ACCELERATED_MACHINE_TYPES with all GPU machine definitions', () => {
      expect(DATAPROC_ACCELERATED_MACHINE_TYPES).toEqual([
        {
          name: 'l4-4',
          label: 'L4 (4 vCPU)',
          displayName: 'l4-4 (4 vCPU, 16 GB, 1 GPU)',
          vCPUs: 4,
          memory: '13384m',
          acceleratorType: 'l4',
          gpuCount: 1,
          category: 'accelerated'
        },
        {
          name: 'l4-8',
          label: 'L4 (8 vCPU)',
          displayName: 'l4-8 (8 vCPU, 32 GB, 1 GPU)',
          vCPUs: 8,
          memory: '26768m',
          acceleratorType: 'l4',
          gpuCount: 1,
          category: 'accelerated'
        },
        {
          name: 'l4-12',
          label: 'L4 (12 vCPU)',
          displayName: 'l4-12 (12 vCPU, 48 GB, 1 GPU)',
          vCPUs: 12,
          memory: '40152m',
          acceleratorType: 'l4',
          gpuCount: 1,
          category: 'accelerated'
        },
        {
          name: 'l4-16',
          label: 'L4 (16 vCPU)',
          displayName: 'l4-16 (16 vCPU, 64 GB, 1 GPU)',
          vCPUs: 16,
          memory: '53536m',
          acceleratorType: 'l4',
          gpuCount: 1,
          category: 'accelerated'
        },
        {
          name: 'l4-24',
          label: 'L4 (24 vCPU)',
          displayName: 'l4-24 (24 vCPU, 96 GB, 2 GPUs)',
          vCPUs: 24,
          memory: '113072m',
          acceleratorType: 'l4',
          gpuCount: 2,
          category: 'accelerated'
        },
        {
          name: 'l4-48',
          label: 'L4 (48 vCPU)',
          displayName: 'l4-48 (48 vCPU, 192 GB, 4 GPUs)',
          vCPUs: 48,
          memory: '160608m',
          acceleratorType: 'l4',
          gpuCount: 4,
          category: 'accelerated'
        },
        {
          name: 'l4-96',
          label: 'L4 (96 vCPU)',
          displayName: 'l4-96 (96 vCPU, 384 GB, 8 GPUs)',
          vCPUs: 96,
          memory: '321216m',
          acceleratorType: 'l4',
          gpuCount: 8,
          category: 'accelerated'
        },
        {
          name: 'a100-40',
          label: 'A100 40GB (12 vCPU)',
          displayName: 'a100-40 (12 vCPU, 78 GB, 1 GPU)',
          vCPUs: 12,
          memory: '78040m',
          acceleratorType: 'a100-40',
          gpuCount: 1,
          category: 'accelerated'
        },
        {
          name: 'a100-80',
          label: 'A100 80GB (12 vCPU)',
          displayName: 'a100-80 (12 vCPU, 165 GB, 1 GPU)',
          vCPUs: 12,
          memory: '165080m',
          acceleratorType: 'a100-80',
          gpuCount: 1,
          category: 'accelerated'
        }
      ]);
    });

    it('includes general and standard-tier default executor types in DATAPROC_STANDARD_MACHINE_TYPES', () => {
      const standardNames = DATAPROC_STANDARD_MACHINE_TYPES.map(
        machine => machine.name
      );

      expect(standardNames).toContain(DEFAULT_GENERAL_EXECUTOR_TYPE);
      expect(standardNames).toContain(DEFAULT_STANDARD_TIER_EXECUTOR_TYPE);
    });

    it('keeps DEFAULT_STANDARD_TIER_EXECUTOR_TYPE within standard-tier memory per core limit', () => {
      const standardDefault = DATAPROC_STANDARD_MACHINE_TYPES.find(
        machine => machine.name === DEFAULT_STANDARD_TIER_EXECUTOR_TYPE
      );

      expect(standardDefault).toBeDefined();
      if (!standardDefault) {
        return;
      }
      const memoryGb = Number(standardDefault.memory.replace(/g$/, ''));
      expect((memoryGb * 1024) / standardDefault.vCPUs).toBeLessThanOrEqual(
        7424
      );
    });

    it('includes DEFAULT_ACCELERATED_EXECUTOR_TYPE in accelerated machine types with default accelerator', () => {
      const acceleratedDefault = DATAPROC_ACCELERATED_MACHINE_TYPES.find(
        machine => machine.name === DEFAULT_ACCELERATED_EXECUTOR_TYPE
      );

      expect(acceleratedDefault).toBeDefined();
      if (!acceleratedDefault) {
        return;
      }
      expect(acceleratedDefault.acceleratorType).toBe(
        DATAPROC_DEFAULT_ACCELERATOR
      );
    });

    it('ensures standard machine types have unique names, gigabyte memory, and consistent labels', () => {
      const names = DATAPROC_STANDARD_MACHINE_TYPES.map(
        machine => machine.name
      );
      expect(new Set(names).size).toBe(names.length);

      DATAPROC_STANDARD_MACHINE_TYPES.forEach(machine => {
        expect(machine.vCPUs).toBeGreaterThan(0);
        expect(machine.memory).toMatch(/^\d+g$/);
        expect(machine.category).toBe('general');
        expect(machine.label).toContain(machine.name);
        expect(machine.label).toContain(`${machine.vCPUs} vCPU`);
      });
    });

    it('ensures accelerated machine types have unique names, megabyte memory, and GPU metadata', () => {
      const names = DATAPROC_ACCELERATED_MACHINE_TYPES.map(
        machine => machine.name
      );
      expect(new Set(names).size).toBe(names.length);

      DATAPROC_ACCELERATED_MACHINE_TYPES.forEach(machine => {
        const gpuLabel =
          machine.gpuCount === 1 ? '1 GPU' : `${machine.gpuCount} GPUs`;
        expect(machine.vCPUs).toBeGreaterThan(0);
        expect(machine.gpuCount).toBeGreaterThan(0);
        expect(machine.memory).toMatch(/^\d+m$/);
        expect(machine.category).toBe('accelerated');
        expect(machine.displayName).toContain(machine.name);
        expect(machine.displayName).toContain(`${machine.vCPUs} vCPU`);
        expect(machine.displayName).toContain(gpuLabel);
      });
    });

    it('keeps standard and accelerated machine type names disjoint', () => {
      const standardNames = new Set(
        DATAPROC_STANDARD_MACHINE_TYPES.map(machine => machine.name)
      );

      DATAPROC_ACCELERATED_MACHINE_TYPES.forEach(machine => {
        expect(standardNames.has(machine.name)).toBe(false);
      });
    });
  });

  describe('disk tiers, disk sizes, and local SSD constraints', () => {
    it('exports HDD and SSD disk tier labels and ordered DISK_TIER_OPTIONS', () => {
      expect(DISK_TIER_HDD).toBe('HDD (standard)');
      expect(DISK_TIER_SSD).toBe('SSD (premium)');
      expect(DISK_TIER_OPTIONS).toEqual([DISK_TIER_HDD, DISK_TIER_SSD]);
    });

    it('exports DEFAULT_HDD_DISK_SIZE and DEFAULT_SSD_DISK_SIZE', () => {
      expect(DEFAULT_HDD_DISK_SIZE).toBe('400 GiB');
      expect(DEFAULT_SSD_DISK_SIZE).toBe('375 GiB');
    });

    it('exports HDD_DISK_SIZES from 300 GiB to 1500 GiB in 100 GiB steps', () => {
      expect(HDD_DISK_SIZES).toEqual([
        '300 GiB',
        '400 GiB',
        '500 GiB',
        '600 GiB',
        '700 GiB',
        '800 GiB',
        '900 GiB',
        '1000 GiB',
        '1100 GiB',
        '1200 GiB',
        '1300 GiB',
        '1400 GiB',
        '1500 GiB'
      ]);

      const numericSizes = HDD_DISK_SIZES.map(parseGiB);
      for (let i = 1; i < numericSizes.length; i++) {
        expect(numericSizes[i] - numericSizes[i - 1]).toBe(100);
      }
    });

    it('exports SSD_DISK_SIZES as strictly ascending multiples of 375 GiB', () => {
      expect(SSD_DISK_SIZES).toEqual([
        '375 GiB',
        '750 GiB',
        '1500 GiB',
        '3000 GiB',
        '6000 GiB',
        '9000 GiB'
      ]);

      const numericSizes = SSD_DISK_SIZES.map(parseGiB);
      numericSizes.forEach((size, index) => {
        expect(size % 375).toBe(0);
        if (index > 0) {
          expect(size).toBeGreaterThan(numericSizes[index - 1]);
        }
      });
    });

    it('exports SELECTABLE_SSD_DISK_SIZES as a prefix subset of SSD_DISK_SIZES capped at 1500 GiB', () => {
      expect(SELECTABLE_SSD_DISK_SIZES).toEqual([
        '375 GiB',
        '750 GiB',
        '1500 GiB'
      ]);
      expect(SSD_DISK_SIZES.slice(0, SELECTABLE_SSD_DISK_SIZES.length)).toEqual(
        SELECTABLE_SSD_DISK_SIZES
      );
    });

    it('includes DEFAULT_HDD_DISK_SIZE in HDD_DISK_SIZES', () => {
      expect(HDD_DISK_SIZES).toContain(DEFAULT_HDD_DISK_SIZE);
    });

    it('includes DEFAULT_SSD_DISK_SIZE in SELECTABLE_SSD_DISK_SIZES and SSD_DISK_SIZES', () => {
      expect(SELECTABLE_SSD_DISK_SIZES).toContain(DEFAULT_SSD_DISK_SIZE);
      expect(SSD_DISK_SIZES).toContain(DEFAULT_SSD_DISK_SIZE);
    });

    it('exports MAX_VCPUS_FOR_SINGLE_LOCAL_SSD and MIN_MULTI_LOCAL_SSD_DISK_SIZE', () => {
      expect(MAX_VCPUS_FOR_SINGLE_LOCAL_SSD).toBe(10);
      expect(MIN_MULTI_LOCAL_SSD_DISK_SIZE).toBe('750 GiB');
    });

    it('includes MIN_MULTI_LOCAL_SSD_DISK_SIZE in SELECTABLE_SSD_DISK_SIZES', () => {
      expect(SELECTABLE_SSD_DISK_SIZES).toContain(
        MIN_MULTI_LOCAL_SSD_DISK_SIZE
      );
    });

    it('sets MIN_MULTI_LOCAL_SSD_DISK_SIZE strictly larger than DEFAULT_SSD_DISK_SIZE', () => {
      expect(parseGiB(MIN_MULTI_LOCAL_SSD_DISK_SIZE)).toBeGreaterThan(
        parseGiB(DEFAULT_SSD_DISK_SIZE)
      );
    });
  });

  describe('UI copy, helper messages, and section labels', () => {
    it('exports job file, main class, argument, and restart helper messages', () => {
      expect(QUERY_FILE_MESSAGE).toBe(
        'Can be a GCS file with the gs:// prefix, an HDFS file on the cluster with the hdfs:// prefix, or a local file on the cluster with the file:// prefix'
      );
      expect(MAIN_CLASS_MESSAGE).toBe(
        'The fully qualified name of a class in a provided or standard jar file, for example, com.example.wordcount, or a provided jar file to use the main class of that jar file'
      );
      expect(JAR_FILE_MESSAGE).toBe(
        'Jar files are included in the CLASSPATH. Can be a GCS file with the gs:// prefix, an HDFS file on the cluster with the hdfs:// prefix, or a local file on the cluster with the file:// prefix.'
      );
      expect(FILES_MESSAGE).toBe(
        'Files are included in the working directory of each executor. Can be a GCS file with the gs:// prefix, an HDFS file on the cluster with the hdfs:// prefix, or a local file on the cluster with the file:// prefix.'
      );
      expect(ARCHIVE_FILES_MESSAGE).toBe(
        'Archive files are extracted in the Spark working directory. Can be a GCS file with the gs:// prefix, an HDFS file on the cluster with the hdfs:// prefix, or a local file on the cluster with the file:// prefix. Supported file types: .jar, .tar, .tar.gz, .tgz, .zip'
      );
      expect(ARGUMENTS_MESSAGE).toBe(
        'Additional arguments to pass to the main class. Press Return after each argument.'
      );
      expect(MAX_RESTART_MESSAGE).toBe(
        'Leave blank if you do not want to allow automatic restarts on job failure. '
      );
    });

    it('exports metastore and custom container helper messages', () => {
      expect(METASTORE_MESSAGE).toBe(
        'We recommend this option to persist table metadata when the batch finishes processing. A metastore can be shared across many serverless batches in different projects and GCP regions.'
      );
      expect(METASTORE_LOADING_LABEL).toBe(
        'Loading Metastore Service From Other Regions'
      );
      expect(CUSTOM_CONTAINER_MESSAGE).toBe(
        'Specify a custom container image to add Java or Python dependencies not provided by the default container'
      );
      expect(CUSTOM_CONTAINER_MESSAGE_PART).toBe(
        'image. You must host your custom container on'
      );
    });

    it('exports encryption key, network tag, and login error messages', () => {
      expect(KEY_MESSAGE).toBe(
        'Example format:projects/<project-name>/locations/<location-name>/keyRings/<keyring-name>/cryptoKeys/<key-name>'
      );
      expect(NETWORK_TAG_MESSAGE).toBe(
        'Network tags are text attributes you can add to make firewall rules and routes applicable to specific VM instances.'
      );
      expect(LOGIN_ERROR_MESSAGE).toBe(
        'Please navigate to Settings -> Google BigQuery Settings to login and continue'
      );
    });

    it('exports runtime profile intro and tier section copy', () => {
      expect(RUNTIME_PROFILE_INTRO_TEXT).toBe(
        'A runtime profile is a reusable set of Serverless Spark runtime settings, such as executor configuration. You can create interactive notebooks and submit workloads with a runtime profile.'
      );
      expect(TIER_SECTION_TITLE).toBe('Tier');
      expect(TIER_SECTION_SUBTITLE).toBe(
        'Managed Service for Apache Spark offers two tiers for workload execution. Use premium tier for accelerated machine types and faster workload execution.'
      );
      expect(TIER_PREMIUM_TITLE).toBe('Premium');
      expect(TIER_PREMIUM_DESC).toBe(
        'Optimized for complex or latency-sensitive queries with acceleration engines.'
      );
      expect(TIER_STANDARD_TITLE).toBe('Standard');
      expect(TIER_STANDARD_DESC).toBe(
        'Standard Spark execution environment for routine data processing.'
      );
      expect(TIER_STANDARD_INFO_BANNER).toBe(
        'Standard tier will only affect batch execution. Interactive sessions always execute on premium tier.'
      );
    });

    it('exports Lightning Engine checkbox label and description', () => {
      expect(LIGHTNING_ENGINE_CHECKBOX_LABEL).toBe(
        'Enable Lightning Engine to accelerate performance'
      );
      expect(LIGHTNING_ENGINE_CHECKBOX_DESC).toBe(
        'Turn on to accelerate your Spark jobs with Lightning Engine.'
      );
    });

    it('exports executor configuration section and category copy', () => {
      expect(EXECUTOR_CONFIG_SECTION_TITLE).toBe('Executor configuration');
      expect(EXECUTOR_CONFIG_SECTION_SUBTITLE).toBe(
        'The size and configuration of the Spark driver and executors that run your workload. You can choose a separate configuration for the driver under additional configuration.'
      );
      expect(EXECUTOR_CATEGORY_GENERAL_TITLE).toBe('General');
      expect(EXECUTOR_CATEGORY_GENERAL_SUB1).toBe('CPU only');
      expect(EXECUTOR_CATEGORY_GENERAL_SUB2).toBe(
        'Suited for most ETL workloads'
      );
      expect(EXECUTOR_CATEGORY_ACCELERATED_TITLE).toBe('Accelerated');
      expect(EXECUTOR_CATEGORY_ACCELERATED_SUB1).toBe('Includes GPUs');
      expect(EXECUTOR_CATEGORY_ACCELERATED_SUB2).toBe(
        'Best for data science and AI/ML workloads'
      );
      expect(EXECUTOR_CATEGORY_ACCELERATED_SUB3).toBe(
        'Available with premium tier only'
      );
      expect(EXECUTOR_SHAPES_SUBHEADING).toBe(
        'Shapes for common workloads, optimized for cost and flexibility'
      );
      expect(EXECUTOR_ACCELERATED_SHAPES_SUBHEADING).toBe(
        'Shapes with GPUs attached, for training and inference workloads'
      );
    });

    it('exports executor and driver edit drawer headings, subtitles, and checkbox copy', () => {
      expect(EXECUTOR_DRIVER_DRAWER_TITLE).toBe(
        'Executor and driver configuration'
      );
      expect(EXECUTOR_DRIVER_DRAWER_SUBTITLE).toBe(
        'Customize compute tier, driver, and executor configuration for your workloads.'
      );
      expect(EXECUTOR_ONLY_SUBTITLE).toBe('Executors run your tasks.');
      expect(EXECUTOR_SHARED_SUBTITLE).toBe(
        'The driver and executors will share the same machine type and disk configuration.'
      );
      expect(DIFFERENT_DRIVER_CHECKBOX_LABEL).toBe(
        'Use different configuration for driver'
      );
      expect(DIFFERENT_DRIVER_CHECKBOX_DESC).toBe(
        'Driver will match executor settings unless checked.'
      );
      expect(DRIVER_CONFIG_SECTION_TITLE).toBe('Driver configuration');
      expect(DRIVER_CONFIG_SECTION_SUBTITLE).toBe(
        'The driver coordinates your executors and manages metadata.'
      );
    });

    it('exports disk helper texts for standard tier, accelerated, and default modes', () => {
      expect(DISK_HELPER_TEXT_STANDARD_TIER).toBe(
        'HDD (standard) is used for batch workloads on standard tier.'
      );
      expect(DISK_HELPER_TEXT_ACCELERATED).toBe(
        'SSD (premium) is used for accelerated machine types.'
      );
      expect(DISK_HELPER_TEXT_DEFAULT).toBe(
        'HDD (standard) suits most workloads. SSD (premium) costs more and pays off on shuffle-heavy or spill-heavy jobs.'
      );
    });
  });
});
