import React from "react";
import { Button, Dropdown, message } from "antd";
import { CSVLink } from "react-csv";
import { useParams } from "react-router-dom";
import { useState } from "react";
import {
  FileExcelOutlined,
  CopyOutlined,
  SaveOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { objectToQueryString } from "../lib/utils";
import { useLanguage } from "../context/LanguageContext";
import SaveIndexViewModal from "./SaveIndexViewModal";

function Export({
  data,
  loading,
  columns,
  pagination,
  savingView = false,
  onSaveView,
}) {
  const orgData = [...(Array.isArray(data) ? data : [])];
  const { t } = useLanguage();
  const orgColumns = [...(Array.isArray(columns) ? columns : [])];
  const { pageModule } = useParams();
  const [saveViewOpen, setSaveViewOpen] = useState(false);

  const handleShare = async () => {
    const url = `${window.location.href}?${objectToQueryString(pagination, columns)}`;

    // First check whether the browser supports the Web Share API.
    if (navigator.share) {
      try {
        await navigator.share({
          url,
        });
      } catch (error) {}
      return;
    }

    // Fallback: Clipboard API (requires secure context) or execCommand
    try {
      if (navigator.clipboard != null && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(url);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = url;
        textArea.style.position = "fixed";
        textArea.style.left = "-9999px";
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
      }
      message.success(t.LINK_COPIED);
    } catch (error) {
      message.error(t.LINK_COPY_FAILED);
    }
  };
  const getHeader = () => {
    return orgColumns
      .filter((item) => item.fieldName)
      .map((item) => ({ label: item.field?.display, key: item.fieldName }));
  };

  const getData = (d) => {
    // Create a deep copy of the data to avoid mutating the original
    const newData = d.map((item) => ({ ...item }));

    orgColumns.forEach((element) => {
      if (typeof element.dataSet === "object" && element.dataSet !== null) {
        if (Object.keys(element.dataSet).length > 0) {
          newData.forEach((item) => {
            item[element.fieldName] = element.dataSet[item[element.fieldName]];
          });
        }
      }
      if (element.type === "DatePicker") {
        newData.forEach((item) => {
          item[element.fieldName] =
            item[element.fieldName] !== null
              ? dayjs(item[element.fieldName]).format("YYYY-MM-DD")
              : "-";
        });
      }
    });
    return newData;
  };

  const items = [
    {
      label: (
        <CSVLink
          filename={`${pageModule}_data.csv`}
          data={getData(orgData)}
          headers={getHeader()}
        >
          <div>{t.EXPORT_THIS_TABLE}</div>
        </CSVLink>
      ),
      key: "1",
      icon: <FileExcelOutlined />,
    },
    {
      label: <> {t.SHARE_THIS_TABLE}</>,
      key: "3",
      icon: <CopyOutlined />,
      onClick: () => {
        handleShare();
      },
    },
  ];

  if (typeof onSaveView === "function") {
    items.push({
      label: <>{t.SAVE_VIEW}</>,
      key: "4",
      icon: <SaveOutlined />,
      onClick: () => {
        setSaveViewOpen(true);
      },
    });
  }

  return (
    <>
      <Dropdown menu={{ items }} trigger={["click"]} placement="bottomRight">
        <Button icon={<FileExcelOutlined />} />
      </Dropdown>
      {typeof onSaveView === "function" && (
        <SaveIndexViewModal
          open={saveViewOpen}
          loading={savingView}
          onCancel={() => setSaveViewOpen(false)}
          onSave={async (payload) => {
            const ok = await onSaveView({
              ...payload,
              columns: orgColumns,
            });
            if (ok) setSaveViewOpen(false);
            return ok;
          }}
        />
      )}
    </>
  );
}

export default Export;
