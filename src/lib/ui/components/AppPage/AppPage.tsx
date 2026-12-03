import type { ReactNode } from "react";
import { interfaceLanguage } from "../../../i18n/locale";
import { AppText } from "../AppText/AppText";
import { AppTitle } from "../AppTitle/AppTitle";

export const AppPage = ({
  title,
  section,
  children,
}: {
  title: string;
  section: string;
  children: ReactNode;
}) => (
  <section className="okr-app-page">
    <header className="okr-app-page-header">
      <AppTitle>{title}</AppTitle>
      <nav
        aria-label={
          {
            tr: "Gezinme yolu",
            en: "Breadcrumb",
            de: "Brotkrümelnavigation",
            ru: "Навигационная цепочка",
          }[interfaceLanguage]
        }
      >
        <ol>
          <li>
            <AppText as="span" variant="caption">
              {section}
            </AppText>
          </li>
          <li aria-current="page">
            <AppText as="span" variant="caption">
              {title}
            </AppText>
          </li>
        </ol>
      </nav>
    </header>
    {children}
  </section>
);
