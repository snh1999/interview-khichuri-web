import { BuildingsIcon, CaretRightIcon } from "@phosphor-icons/react";
import { Link } from "react-router";
import type { ICompany } from "@/api/lookups";
import {
  getCompanyAliasLine,
  getCompanyPath,
  getCompanySignalLine,
} from "@/components/company/company.helpers.ts";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemMedia,
} from "@/components/ui/item.tsx";

interface IProps {
  company: ICompany;
}

export const CompanyListRow = ({ company }: Readonly<IProps>) => {
  const aliasLine = getCompanyAliasLine(company);

  return (
    <Item
      className="bg-card hover:bg-muted/40"
      render={
        <Link
          aria-label={`View ${company.name}`}
          to={getCompanyPath(company.id)}
        />
      }
      variant="outline"
    >
      <ItemMedia variant="icon">
        <BuildingsIcon />
      </ItemMedia>
      <ItemContent className="min-w-0 gap-0.5">
        <h2 className="text-md min-w-0 flex-1 truncate" title={company.name}>
          {company.name}
        </h2>
        {aliasLine ? (
          <span className="text-muted-foreground truncate text-xs">
            {aliasLine}
          </span>
        ) : null}
        <span className="text-muted-foreground truncate text-xs">
          {getCompanySignalLine(company)}
        </span>
      </ItemContent>
      <ItemActions>
        <CaretRightIcon className="text-muted-foreground size-4 shrink-0" />
      </ItemActions>
    </Item>
  );
};
