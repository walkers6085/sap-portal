import { describe, expect, it } from 'vitest';
import { extractSectionsFromStorage, parseConfluenceUrl } from '../confluence-dc';

describe('parseConfluenceUrl', () => {
  it('parses viewpage.action?pageId= URL', () => {
    expect(
      parseConfluenceUrl('https://confluence.company.local/pages/viewpage.action?pageId=410101')
    ).toEqual({ pageId: '410101' });
  });

  it('parses /spaces/SPACE/pages/ID/Title URL', () => {
    expect(
      parseConfluenceUrl('https://confluence.company.local/spaces/SAP/pages/123456/Tech+Spec')
    ).toEqual({ pageId: '123456' });
  });

  it('parses /display/SPACE/Title URL', () => {
    expect(
      parseConfluenceUrl('https://confluence.company.local/display/SAP/FI-001+Technical+Spec')
    ).toEqual({ spaceKey: 'SAP', title: 'FI-001 Technical Spec' });
  });

  it('returns null for invalid URLs', () => {
    expect(parseConfluenceUrl('not-a-url')).toBeNull();
  });
});

describe('extractSectionsFromStorage', () => {
  it('extracts clean headings from Confluence storage HTML', () => {
    const html = `
      <h1><span>1. Цель</span></h1>
      <p>Описание</p>
      <h2>2. Архитектура <strong>S/4HANA</strong></h2>
      <h3>3. Тест-кейсы</h3>
    `;
    expect(extractSectionsFromStorage(html)).toEqual([
      '1. Цель',
      '2. Архитектура S/4HANA',
      '3. Тест-кейсы',
    ]);
  });
});
