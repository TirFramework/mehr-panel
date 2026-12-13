import React, { useMemo } from "react";
import { App, Button, Select } from "antd";
import { CloseOutlined } from "@ant-design/icons";
import { viewKey } from "../lib/indexViews";
import { useLanguage } from "../context/LanguageContext";

/**
 * Dropdown before index search for switching / deleting saved views.
 */
function IndexViewsSelect({
  views,
  activeViewKey,
  defaultViewKey,
  onSelect,
  onDelete,
  defaultLabel,
  deleting = false,
}) {
  const { t } = useLanguage();
  const { modal } = App.useApp();

  const options = useMemo(() => {
    if (!Array.isArray(views) || views.length === 0) return [];

    return [
      {
        value: defaultViewKey,
        label: defaultLabel,
        color: null,
        deletable: false,
      },
      ...views.map((view, index) => {
        const key = viewKey(view, index);
        return {
          value: key,
          label: view.name || key,
          color: view.color || "#1677ff",
          deletable: true,
          view,
        };
      }),
    ];
  }, [views, defaultViewKey, defaultLabel]);

  if (options.length === 0) return null;

  const confirmDelete = (key, name, event) => {
    event?.domEvent?.stopPropagation?.();
    event?.stopPropagation?.();
    if (typeof onDelete !== "function" || deleting) return;

    modal.confirm({
      title: t.VIEW_DELETE_CONFIRM_TITLE,
      content: t.VIEW_DELETE_CONFIRM.replace("{name}", name),
      okText: t.DELETE,
      okType: "danger",
      cancelText: t.CANCEL,
      className: "index-views-delete-modal",
      centered: true,
      onOk: () => onDelete(key),
    });
  };

  return (
    <Select
      className="index-views-select"
      size="large"
      value={activeViewKey}
      onChange={onSelect}
      options={options}
      popupMatchSelectWidth={false}
      optionRender={(option) => {
        const data = option.data || {};
        return (
          <div className="index-views-select__option">
            <span className="index-views-select__option-main">
              {data.color ? (
                <span
                  className="index-views-select__swatch"
                  style={{ backgroundColor: data.color }}
                  aria-hidden
                />
              ) : null}
              <span className="index-views-select__option-label">
                {option.label}
              </span>
            </span>
            {data.deletable ? (
              <Button
                type="text"
                size="small"
                danger
                className="index-views-select__delete"
                icon={<CloseOutlined />}
                loading={deleting}
                aria-label={t.DELETE}
                onClick={(e) => confirmDelete(data.value, data.label, e)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
              />
            ) : null}
          </div>
        );
      }}
      labelRender={(props) => {
        const selected =
          options.find((item) => item.value === props.value) || options[0];
        return (
          <span className="index-views-select__value">
            {selected?.color ? (
              <span
                className="index-views-select__swatch"
                style={{ backgroundColor: selected.color }}
                aria-hidden
              />
            ) : null}
            {selected?.label || props.label}
          </span>
        );
      }}
    />
  );
}

export default IndexViewsSelect;
