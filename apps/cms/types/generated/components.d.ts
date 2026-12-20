import type { Attribute, Schema } from '@strapi/strapi';

export interface EditorialPublicationNote extends Schema.Component {
  collectionName: 'components_editorial_publication_notes';
  info: { displayName: 'Zašto ovo objavljujemo'; description: 'Javna beleška uz članak sa opcionom ilustracijom.' };
  attributes: {
    isVisible: Attribute.Boolean & Attribute.DefaultTo<true>;
    illustration: Attribute.Media<'images'>;
    lead: Attribute.Text;
    explanation: Attribute.Text;
    lead_en: Attribute.Text;
    explanation_en: Attribute.Text;
    lead_tr: Attribute.Text;
    explanation_tr: Attribute.Text;
    lead_fr: Attribute.Text;
    explanation_fr: Attribute.Text;
    lead_de: Attribute.Text;
    explanation_de: Attribute.Text;
    lead_es: Attribute.Text;
    explanation_es: Attribute.Text;
    lead_el: Attribute.Text;
    explanation_el: Attribute.Text;
    lead_ar: Attribute.Text;
    explanation_ar: Attribute.Text;
  };
}

export interface SharedArticleDocument extends Schema.Component {
  collectionName: 'components_shared_article_documents';
  info: { displayName: 'Dokument uz tekst'; description: 'PDF do 15 MB iz Media Library. Dokument se otvara tek na zahtev čitaoca.' };
  attributes: {
    pdfFile: Attribute.Media<'files'> & Attribute.Required;
    title: Attribute.String & Attribute.Required & Attribute.SetMinMaxLength<{ maxLength: 240 }>;
    description: Attribute.Text;
    linkLabel: Attribute.String & Attribute.SetMinMaxLength<{ maxLength: 120 }>;
  };
}

export interface PeopleCustomSection extends Schema.Component {
  collectionName: 'components_people_custom_sections';
  info: {
    displayName: 'Custom Section';
  };
  attributes: {
    body: Attribute.Text;
    body_ar: Attribute.Text;
    body_de: Attribute.Text;
    body_el: Attribute.Text;
    body_en: Attribute.Text;
    body_es: Attribute.Text;
    body_fr: Attribute.Text;
    body_tr: Attribute.Text;
    title: Attribute.String & Attribute.Required;
    title_ar: Attribute.String;
    title_de: Attribute.String;
    title_el: Attribute.String;
    title_en: Attribute.String;
    title_es: Attribute.String;
    title_fr: Attribute.String;
    title_tr: Attribute.String;
  };
}

export interface PeoplePortfolioEntry extends Schema.Component {
  collectionName: 'components_people_portfolio_entries';
  info: {
    displayName: 'Portfolio Entry';
  };
  attributes: {
    description: Attribute.Text;
    description_ar: Attribute.Text;
    description_de: Attribute.Text;
    description_el: Attribute.Text;
    description_en: Attribute.Text;
    description_es: Attribute.Text;
    description_fr: Attribute.Text;
    description_tr: Attribute.Text;
    location: Attribute.String;
    location_ar: Attribute.String;
    location_de: Attribute.String;
    location_el: Attribute.String;
    location_en: Attribute.String;
    location_es: Attribute.String;
    location_fr: Attribute.String;
    location_tr: Attribute.String;
    organisation: Attribute.String;
    organisation_ar: Attribute.String;
    organisation_de: Attribute.String;
    organisation_el: Attribute.String;
    organisation_en: Attribute.String;
    organisation_es: Attribute.String;
    organisation_fr: Attribute.String;
    organisation_tr: Attribute.String;
    period: Attribute.String;
    period_ar: Attribute.String;
    period_de: Attribute.String;
    period_el: Attribute.String;
    period_en: Attribute.String;
    period_es: Attribute.String;
    period_fr: Attribute.String;
    period_tr: Attribute.String;
    subtitle: Attribute.String;
    subtitle_ar: Attribute.String;
    subtitle_de: Attribute.String;
    subtitle_el: Attribute.String;
    subtitle_en: Attribute.String;
    subtitle_es: Attribute.String;
    subtitle_fr: Attribute.String;
    subtitle_tr: Attribute.String;
    title: Attribute.String & Attribute.Required;
    title_ar: Attribute.String;
    title_de: Attribute.String;
    title_el: Attribute.String;
    title_en: Attribute.String;
    title_es: Attribute.String;
    title_fr: Attribute.String;
    title_tr: Attribute.String;
    url: Attribute.String;
  };
}

export interface PeoplePortfolioTag extends Schema.Component {
  collectionName: 'components_people_portfolio_tags';
  info: {
    displayName: 'Portfolio Tag';
  };
  attributes: {
    label: Attribute.String & Attribute.Required;
    label_ar: Attribute.String;
    label_de: Attribute.String;
    label_el: Attribute.String;
    label_en: Attribute.String;
    label_es: Attribute.String;
    label_fr: Attribute.String;
    label_tr: Attribute.String;
  };
}

export interface PeopleTimelineItem extends Schema.Component {
  collectionName: 'components_people_timeline_items';
  info: {
    displayName: 'Timeline Item';
  };
  attributes: {
    description: Attribute.Text;
    description_ar: Attribute.Text;
    description_de: Attribute.Text;
    description_el: Attribute.Text;
    description_en: Attribute.Text;
    description_es: Attribute.Text;
    description_fr: Attribute.Text;
    description_tr: Attribute.Text;
    location: Attribute.String;
    location_ar: Attribute.String;
    location_de: Attribute.String;
    location_el: Attribute.String;
    location_en: Attribute.String;
    location_es: Attribute.String;
    location_fr: Attribute.String;
    location_tr: Attribute.String;
    title: Attribute.String & Attribute.Required;
    title_ar: Attribute.String;
    title_de: Attribute.String;
    title_el: Attribute.String;
    title_en: Attribute.String;
    title_es: Attribute.String;
    title_fr: Attribute.String;
    title_tr: Attribute.String;
    type: Attribute.Enumeration<
      ['education', 'work', 'project', 'publication', 'award', 'fieldwork']
    > &
      Attribute.DefaultTo<'work'>;
    year: Attribute.String & Attribute.Required;
  };
}

export interface SharedArticleImageCredit extends Schema.Component {
  collectionName: 'components_shared_article_image_credits';
  info: {
    displayName: 'Article image credit';
  };
  attributes: {
    adminLabel: Attribute.Text & Attribute.Private;
    altText: Attribute.Text;
    altText_ar: Attribute.Text;
    altText_de: Attribute.Text;
    altText_el: Attribute.Text;
    altText_en: Attribute.Text;
    altText_es: Attribute.Text;
    altText_fr: Attribute.Text;
    altText_tr: Attribute.Text;
    authorName: Attribute.Text;
    caption: Attribute.Text;
    caption_ar: Attribute.Text;
    caption_de: Attribute.Text;
    caption_el: Attribute.Text;
    caption_en: Attribute.Text;
    caption_es: Attribute.Text;
    caption_fr: Attribute.Text;
    caption_tr: Attribute.Text;
    copyrightNotice: Attribute.Text;
    creditType: Attribute.Enumeration<
      [
        'own',
        'avangarda',
        'external',
        'agency',
        'archive',
        'generated',
        'unknown'
      ]
    > &
      Attribute.DefaultTo<'avangarda'>;
    downloadable: Attribute.Boolean & Attribute.DefaultTo<false>;
    image: Attribute.Media<'images'>;
    insertAfterParagraph: Attribute.Integer;
    internalName: Attribute.String & Attribute.Private & Attribute.SetMinMaxLength<{ maxLength: 255 }>;
    layout: Attribute.Enumeration<['full', 'wide', 'inline']> &
      Attribute.DefaultTo<'full'>;
    license: Attribute.Text;
    matchUrl: Attribute.Text;
    showCredit: Attribute.Boolean & Attribute.DefaultTo<true>;
    sourceName: Attribute.Text;
    sourceUrl: Attribute.Text;
    watermark: Attribute.Boolean & Attribute.DefaultTo<false>;
    year: Attribute.Integer;
    photoDate: Attribute.String & Attribute.SetMinMaxLength<{ maxLength: 10 }>;
    rotation: Attribute.Integer & Attribute.SetMinMax<{ min: 0; max: 270 }>;
  };
}

export interface SharedCta extends Schema.Component {
  collectionName: 'components_shared_ctas';
  info: {
    displayName: 'CTA';
  };
  attributes: {
    label: Attribute.String;
    label_ar: Attribute.String;
    label_de: Attribute.String;
    label_el: Attribute.String;
    label_en: Attribute.String;
    label_es: Attribute.String;
    label_fr: Attribute.String;
    label_tr: Attribute.String;
    type: Attribute.Enumeration<['watch', 'read', 'listen', 'support', 'join']>;
    url: Attribute.String;
  };
}

export interface SharedEditorialControl extends Schema.Component {
  collectionName: 'components_shared_editorial_controls';
  info: {
    displayName: 'Editorial Control';
  };
  attributes: {
    isBreaking: Attribute.Boolean & Attribute.DefaultTo<false>;
    isFeatured: Attribute.Boolean & Attribute.DefaultTo<false>;
    isTrending: Attribute.Boolean & Attribute.DefaultTo<false>;
    priority: Attribute.Integer & Attribute.DefaultTo<0>;
  };
}

export interface SharedHomepageEditorialCard extends Schema.Component {
  collectionName: 'components_shared_homepage_editorial_cards';
  info: {
    displayName: 'Homepage editorial card';
  };
  attributes: {
    ctaHref: Attribute.String;
    ctaLabel: Attribute.String;
    ctaLabel_ar: Attribute.String;
    ctaLabel_de: Attribute.String;
    ctaLabel_el: Attribute.String;
    ctaLabel_en: Attribute.String;
    ctaLabel_es: Attribute.String;
    ctaLabel_fr: Attribute.String;
    ctaLabel_tr: Attribute.String;
    label: Attribute.String;
    label_ar: Attribute.String;
    label_de: Attribute.String;
    label_el: Attribute.String;
    label_en: Attribute.String;
    label_es: Attribute.String;
    label_fr: Attribute.String;
    label_tr: Attribute.String;
    text: Attribute.Text & Attribute.Required;
    text_ar: Attribute.Text;
    text_de: Attribute.Text;
    text_el: Attribute.Text;
    text_en: Attribute.Text;
    text_es: Attribute.Text;
    text_fr: Attribute.Text;
    text_tr: Attribute.Text;
    title: Attribute.String & Attribute.Required;
    title_ar: Attribute.String;
    title_de: Attribute.String;
    title_el: Attribute.String;
    title_en: Attribute.String;
    title_es: Attribute.String;
    title_fr: Attribute.String;
    title_tr: Attribute.String;
  };
}

export interface SharedResourceLinkCard extends Schema.Component {
  collectionName: 'components_shared_resource_link_cards';
  info: {
    displayName: 'Resource link card';
  };
  attributes: {
    description: Attribute.Text;
    description_ar: Attribute.Text;
    description_de: Attribute.Text;
    description_el: Attribute.Text;
    description_en: Attribute.Text;
    description_es: Attribute.Text;
    description_fr: Attribute.Text;
    description_tr: Attribute.Text;
    href: Attribute.String & Attribute.Required;
    linkLabel: Attribute.String;
    linkLabel_ar: Attribute.String;
    linkLabel_de: Attribute.String;
    linkLabel_el: Attribute.String;
    linkLabel_en: Attribute.String;
    linkLabel_es: Attribute.String;
    linkLabel_fr: Attribute.String;
    linkLabel_tr: Attribute.String;
    title: Attribute.String & Attribute.Required;
    title_ar: Attribute.String;
    title_de: Attribute.String;
    title_el: Attribute.String;
    title_en: Attribute.String;
    title_es: Attribute.String;
    title_fr: Attribute.String;
    title_tr: Attribute.String;
  };
}

export interface SharedSeoMeta extends Schema.Component {
  collectionName: 'components_shared_seo_meta';
  info: {
    displayName: 'SEO';
  };
  attributes: {
    seoDescription: Attribute.Text;
    seoDescription_ar: Attribute.Text;
    seoDescription_de: Attribute.Text;
    seoDescription_el: Attribute.Text;
    seoDescription_en: Attribute.Text;
    seoDescription_es: Attribute.Text;
    seoDescription_fr: Attribute.Text;
    seoDescription_tr: Attribute.Text;
    seoTitle: Attribute.String;
    seoTitle_ar: Attribute.String;
    seoTitle_de: Attribute.String;
    seoTitle_el: Attribute.String;
    seoTitle_en: Attribute.String;
    seoTitle_es: Attribute.String;
    seoTitle_fr: Attribute.String;
    seoTitle_tr: Attribute.String;
  };
}

export interface SharedSidebarItem extends Schema.Component {
  collectionName: 'components_shared_sidebar_items';
  info: {
    displayName: 'Sidebar Item';
  };
  attributes: {
    image: Attribute.Media<'images'>;
    link: Attribute.String;
    shortDescription: Attribute.Text;
    shortDescription_ar: Attribute.Text;
    shortDescription_de: Attribute.Text;
    shortDescription_el: Attribute.Text;
    shortDescription_en: Attribute.Text;
    shortDescription_es: Attribute.Text;
    shortDescription_fr: Attribute.Text;
    shortDescription_tr: Attribute.Text;
    title: Attribute.String & Attribute.Required;
    title_ar: Attribute.String;
    title_de: Attribute.String;
    title_el: Attribute.String;
    title_en: Attribute.String;
    title_es: Attribute.String;
    title_fr: Attribute.String;
    title_tr: Attribute.String;
  };
}

export interface SharedSocial extends Schema.Component {
  collectionName: 'components_shared_socials';
  info: {
    displayName: 'Social';
  };
  attributes: {
    platform: Attribute.Enumeration<
      ['instagram', 'tiktok', 'x', 'facebook', 'youtube', 'linkedin', 'website']
    >;
    url: Attribute.String & Attribute.Required;
  };
}

declare module '@strapi/types' {
  export module Shared {
    export interface Components {
      'editorial.publication-note': EditorialPublicationNote;
      'people.custom-section': PeopleCustomSection;
      'people.portfolio-entry': PeoplePortfolioEntry;
      'people.portfolio-tag': PeoplePortfolioTag;
      'people.timeline-item': PeopleTimelineItem;
      'shared.article-image-credit': SharedArticleImageCredit;
      'shared.article-document': SharedArticleDocument;
      'shared.cta': SharedCta;
      'shared.editorial-control': SharedEditorialControl;
      'shared.homepage-editorial-card': SharedHomepageEditorialCard;
      'shared.resource-link-card': SharedResourceLinkCard;
      'shared.seo-meta': SharedSeoMeta;
      'shared.sidebar-item': SharedSidebarItem;
      'shared.social': SharedSocial;
    }
  }
}
