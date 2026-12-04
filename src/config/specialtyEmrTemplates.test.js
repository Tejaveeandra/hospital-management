import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  SPECIALTY_TEMPLATES,
  resolveDepartmentTemplateKey,
  buildNormalValuesForTemplate,
} from './specialtyEmrTemplates.js';

describe('specialtyEmrTemplates', () => {
  it('resolves known department and specialty names case-insensitively', () => {
    assert.equal(resolveDepartmentTemplateKey('Cardiology'), 'CARDIOLOGY');
    assert.equal(resolveDepartmentTemplateKey('Ophthalmology & Eye Care'), 'OPHTHALMOLOGY');
    assert.equal(resolveDepartmentTemplateKey('Paediatrics'), 'PEDIATRICS');
    assert.equal(resolveDepartmentTemplateKey('ENT / Otorhinolaryngology'), 'ENT');
    assert.equal(resolveDepartmentTemplateKey('Orthopedic Surgery'), 'ORTHOPEDIC');
  });

  it('falls back to GENERAL for empty, null, or unknown departments', () => {
    assert.equal(resolveDepartmentTemplateKey(''), 'GENERAL');
    assert.equal(resolveDepartmentTemplateKey(null), 'GENERAL');
    assert.equal(resolveDepartmentTemplateKey('Unknown Department'), 'GENERAL');
  });

  it('builds normal field values for a standard template like CARDIOLOGY', () => {
    const values = buildNormalValuesForTemplate('CARDIOLOGY');
    assert.equal(values.nyhaClass, 'Class I (No limitation)');
    assert.equal(values.ecg, 'Normal Sinus Rhythm');
    assert.equal(values.lvef, '60%');
    assert.equal(values.table, undefined);
  });

  it('builds both field and eye-table normal values for OPHTHALMOLOGY', () => {
    const values = buildNormalValuesForTemplate('OPHTHALMOLOGY');
    assert.equal(values.conjunctiva, 'Normal');
    assert.equal(values.table.od.va, '6/6');
    assert.equal(values.table.os.iop, '14');
  });

  it('falls back to GENERAL template when given an unknown template key', () => {
    const values = buildNormalValuesForTemplate('NON_EXISTENT');
    assert.equal(values.generalAppearance, SPECIALTY_TEMPLATES.GENERAL.fields[0].normalValue);
  });
});
