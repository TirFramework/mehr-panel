import React from "react";
import { App, Tabs } from "antd";
import { viewKey } from "../lib/indexViews";
import { useLanguage } from "../context/LanguageContext";

/**
 * Tabs above the index table for switching / deleting saved views.
 */
function IndexViewsTabs({
  views,
  activeViewKey,
  defaultViewKey,
  onSelect,
  onDelete,
  defaultLabel,
  deleting = false,
}) {
  const { t } = useLanguage();
  // Use App modal so confirm inherits ConfigProvider dark/light tokens.
  const { modal } = App.useApp();

  if (!Array.isArray(views) || views.length === 0) return null;

  const items = [
    {
      key: defaultViewKey,
      label: defaultLabel,
      closable: false,
    },
    ...views.map((view, index) => {
      const key = viewKey(view, index);
      const color = view.color || "#1677ff";
      return {
        key,
        closable: true,
        label: (
          <span className="index-views-tabs__label">
            <span
              className="index-views-tabs__swatch"
              style={{ backgroundColor: color }}
              aria-hidden
            />
            {view.name || key}
          </span>
        ),
      };
    }),
  ];

  const handleEdit = (targetKey, action) => {
    if (action !== "remove" || !targetKey || targetKey === defaultViewKey) {
      return;
    }
    if (typeof onDelete !== "function" || deleting) return;

    const view = views.find((v, i) => viewKey(v, i) === targetKey);
    const name = view?.name || targetKey;

    modal.confirm({
      title: t.VIEW_DELETE_CONFIRM_TITLE,
      content: t.VIEW_DELETE_CONFIRM.replace("{name}", name),
      okText: t.DELETE,
      okType: "danger",
      cancelText: t.CANCEL,
      className: "index-views-delete-modal",
      centered: true,
      onOk: () => onDelete(targetKey),
    });
  };

  return (
    <div className="index-views-tabs">
      <Tabs
        type="editable-card"
        hideAdd
        size="small"
        activeKey={activeViewKey}
        onChange={onSelect}
        onEdit={handleEdit}
        items={items}
      />
    </div>
  );
}

export default IndexViewsTabs;
