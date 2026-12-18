import React, { useEffect } from "react";
import PurchaseImport from "./PurchaseImport";

const BooksVs2aImportPage: React.FC = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    document.querySelectorAll("main, [data-scroll-container]").forEach((el) => {
      if (el instanceof HTMLElement) el.scrollTop = 0;
    });
  }, []);

  return (
    <PurchaseImport
      initialMode="Accounting Invoice 2A"
      initialJsonUpload={true}
      jsonOnly={true}
      pageTitle="GSTR-2A JSON Import (Books vs 2A)"
    />
  );
};

export default BooksVs2aImportPage;
