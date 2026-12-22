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

import React, { useEffect, useRef, useState } from 'react';
import { TextField } from '@mui/material';
import { EditDrawer } from '../controls/EditDrawer';
import { VALID_BUCKET_NAME_REGEX } from './runtimeProfileConstants';
import { IRuntimeProfileService } from './runtimeProfileInterface';

interface ICreateBucketDrawerProps {
  externalLinkIcon: React.ReactNode;
  fieldErrorIcon: React.ReactNode;
  service: IRuntimeProfileService;
  onClose: () => void;
  onCreated: (name: string) => void;
}

export const CreateBucketDrawer: React.FC<ICreateBucketDrawerProps> = ({
  externalLinkIcon,
  fieldErrorIcon,
  service,
  onClose,
  onCreated
}) => {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const pending = useRef(false);
  const trimmedName = name.trim();
  const isValid = VALID_BUCKET_NAME_REGEX.test(trimmedName);

  const fieldError = !service.createStorageBucket
    ? 'Bucket creation is unavailable.'
    : name && !isValid
    ? 'Enter a valid bucket name.'
    : error;

  // Closing the drawer cannot undo an insert. Ignore its result after unmount.
  useEffect(
    () => () => {
      pending.current = false;
    },
    []
  );

  const create = async () => {
    if (!isValid || pending.current || !service.createStorageBucket) {
      return;
    }
    pending.current = true;
    setIsCreating(true);
    setError('');
    try {
      const created = await service.createStorageBucket({ name: trimmedName });
      if (pending.current) {
        onCreated(created);
      }
    } catch (err) {
      if (pending.current) {
        setError(
          err instanceof Error ? err.message : 'Could not create bucket.'
        );
      }
    } finally {
      if (pending.current) {
        pending.current = false;
        setIsCreating(false);
      }
    }
  };

  return (
    <EditDrawer
      open
      title="Create a bucket"
      saveLabel={isCreating ? 'Creating…' : 'Create'}
      isSaveDisabled={!isValid || isCreating || !service.createStorageBucket}
      onClose={onClose}
      onSave={create}
    >
      <div className="create-bucket-step-body">
        <div className="create-bucket-subtitle">
          Pick a <strong>globally unique</strong>, permanent name.{' '}
          <a
            className="section-detail-link"
            href="https://cloud.google.com/storage/docs/buckets#naming"
            target="_blank"
            rel="noopener noreferrer"
          >
            Naming guidelines
            {externalLinkIcon}
          </a>
        </div>
        <TextField
          id="create-bucket-name-input"
          inputProps={{ 'aria-label': 'Bucket name' }}
          placeholder="Ex. ‘example’, ‘example_bucket-1’, or ‘example.com’"
          value={name}
          disabled={isCreating}
          onChange={e => {
            setName(e.target.value);
            setError('');
          }}
          size="small"
          fullWidth
          error={Boolean(fieldError)}
          helperText={
            fieldError ? (
              <span className="edit-drawer-error-text" role="alert">
                <span className="edit-drawer-error-icon">{fieldErrorIcon}</span>
                {fieldError}
              </span>
            ) : (
              'Tip: Don’t include any sensitive information'
            )
          }
        />
        <div className="create-bucket-tip">
          This bucket will use Cloud Storage defaults.
        </div>
      </div>
    </EditDrawer>
  );
};
