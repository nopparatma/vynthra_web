export interface I18nText {
  th?: string;
  en?: string;
}

export interface DescriptionItem {
  category?: I18nText;
  content?: I18nText;
  colorCode?: string;
}

export interface Card {
  _id: string;
  name?: I18nText;
  cardSet?: I18nText;
  imageUrl?: string;
  description?: DescriptionItem[];
  prediction?: DescriptionItem[];
}

export interface Position {
  _id: string;
  seq?: number;
  name?: I18nText;
  imageUrl?: string;
  description?: DescriptionItem[];
}
