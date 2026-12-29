import type { LocaleCode } from '@docket/config/src/i18n/locales';

import enHomePage from '../../messages/en/home-page.json';
import enIssueCreate from '../../messages/en/issue-create.json';
import enItemAnswer from '../../messages/en/item-answer.json';
import enItemApprove from '../../messages/en/item-approve.json';
import enItemMarkSeen from '../../messages/en/item-mark-seen.json';
import enItemPage from '../../messages/en/item-page.json';
import enItem from '../../messages/en/item.json';
import enQueue from '../../messages/en/queue.json';
import enRepositoryManage from '../../messages/en/repository-manage.json';
import enSettings from '../../messages/en/settings.json';
import ukHomePage from '../../messages/uk/home-page.json';
import ukIssueCreate from '../../messages/uk/issue-create.json';
import ukItemAnswer from '../../messages/uk/item-answer.json';
import ukItemApprove from '../../messages/uk/item-approve.json';
import ukItemMarkSeen from '../../messages/uk/item-mark-seen.json';
import ukItemPage from '../../messages/uk/item-page.json';
import ukItem from '../../messages/uk/item.json';
import ukQueue from '../../messages/uk/queue.json';
import ukRepositoryManage from '../../messages/uk/repository-manage.json';
import ukSettings from '../../messages/uk/settings.json';

const EN_MESSAGES = {
  homePage: enHomePage,
  issueCreate: enIssueCreate,
  item: enItem,
  itemAnswer: enItemAnswer,
  itemApprove: enItemApprove,
  itemMarkSeen: enItemMarkSeen,
  itemPage: enItemPage,
  queue: enQueue,
  repositoryManage: enRepositoryManage,
  settings: enSettings,
};

export type Messages = typeof EN_MESSAGES;

export const MESSAGES_BY_LOCALE: Record<LocaleCode, Messages> = {
  en: EN_MESSAGES,
  uk: {
    homePage: ukHomePage,
    issueCreate: ukIssueCreate,
    item: ukItem,
    itemAnswer: ukItemAnswer,
    itemApprove: ukItemApprove,
    itemMarkSeen: ukItemMarkSeen,
    itemPage: ukItemPage,
    queue: ukQueue,
    repositoryManage: ukRepositoryManage,
    settings: ukSettings,
  },
};
