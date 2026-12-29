import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validateCivicPhotoUri } from '../src/utils/attachmentValidator.ts';

describe('Civic Evidence Attachment URI Validator', () => {
  it('accepts local file, https, and base64 raster PNG/JPEG/WEBP images', () => {
    assert.equal(validateCivicPhotoUri('file:///data/user/0/photo_1.jpg').valid, true);
    assert.equal(validateCivicPhotoUri('https://cdn.example.in/madurai/img.webp').valid, true);
    assert.equal(validateCivicPhotoUri('data:image/png;base64,iVBORw0KGgo=').valid, true);
  });

  it('rejects javascript:, data:image/svg+xml, and unsupported URI schemes', () => {
    assert.equal(validateCivicPhotoUri('javascript:alert(1)').valid, false);
    assert.equal(validateCivicPhotoUri('data:image/svg+xml;base64,PHN2Zz4=').valid, false);
    assert.equal(validateCivicPhotoUri('http://insecure.example/a.jpg').valid, false);
  });
});
