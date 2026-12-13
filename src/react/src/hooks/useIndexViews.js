import { useCallback, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { message } from "antd";
import { postMehrPanel } from "../api";
import { useGeneralQuery } from "../Request";
import { defaultFilter } from "../constants/config";
import {
  buildViewPayload,
  getModuleViews,
  hasIndexViewsFeature,
  removeModuleView,
  viewKey,
} from "../lib/indexViews";
import { useLanguage } from "../context/LanguageContext";

const DEFAULT_VIEW_KEY = "default";

function appendModuleView(general, pageModule, view) {
  const prev = general && typeof general === "object" ? general : {};
  const raw = prev.views;

  if (Array.isArray(raw)) {
    return {
      ...prev,
      views: [
        ...raw.filter(
          (v) => v?.module !== pageModule || v?.name !== view.name
        ),
        { ...view },
      ],
    };
  }

  const keyed =
    raw && typeof raw === "object" && !Array.isArray(raw) ? { ...raw } : {};
  const list = Array.isArray(keyed[pageModule]) ? [...keyed[pageModule]] : [];
  list.push(view);
  keyed[pageModule] = list;

  return { ...prev, views: keyed };
}

function applyGeneralResponse(queryClient, data, fallback, lang) {
  const generalKey = ["general", lang];
  if (data && typeof data === "object" && "views" in data) {
    queryClient.setQueryData(generalKey, (prev) =>
      prev && typeof prev === "object" ? { ...prev, ...data } : data
    );
    return;
  }
  if (fallback) {
    queryClient.setQueryData(generalKey, fallback);
  }
  queryClient.invalidateQueries({ queryKey: ["general"] });
}

/**
 * Saved index views (filters / search / sorter / columns) via GET+POST /mehr-panel.
 * Save button is always available; tabs appear once the host returns `views`.
 */
export default function useIndexViews({
  pageModule,
  pagination,
  setPagination,
  aiMode,
}) {
  const { t, lang } = useLanguage();
  const queryClient = useQueryClient();
  const { data: general } = useGeneralQuery();

  const moduleViews = useMemo(
    () => getModuleViews(general, pageModule),
    [general, pageModule]
  );

  const [activeViewKey, setActiveViewKey] = useState(DEFAULT_VIEW_KEY);
  const [viewColumns, setViewColumns] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setActiveViewKey(DEFAULT_VIEW_KEY);
    setViewColumns(null);
  }, [pageModule]);

  const applyViewState = useCallback(
    (view) => {
      const nextColumns = Array.isArray(view?.columns) ? view.columns : null;
      setViewColumns(nextColumns?.length ? nextColumns : null);
      setPagination({
        ...pagination,
        ...defaultFilter,
        current: 1,
        pageSize: pagination?.pageSize ?? defaultFilter.pageSize,
        search: view?.search ?? null,
        filters:
          view?.filters && typeof view.filters === "object" ? view.filters : {},
        sorter:
          view?.sorter && typeof view.sorter === "object" ? view.sorter : {},
        aiFilterKeys: [],
        aiQuery: "",
        aiMode: aiMode,
        key: pageModule,
      });
    },
    [pagination, setPagination, pageModule, aiMode]
  );

  const selectView = useCallback(
    (key) => {
      setActiveViewKey(key);
      if (key === DEFAULT_VIEW_KEY) {
        setViewColumns(null);
        setPagination({
          ...defaultFilter,
          aiFilterKeys: [],
          aiQuery: "",
          aiMode: aiMode,
          key: pageModule,
        });
        return;
      }

      const index = moduleViews.findIndex((v, i) => viewKey(v, i) === key);
      const view = index >= 0 ? moduleViews[index] : null;
      if (view) {
        applyViewState(view);
      }
    },
    [moduleViews, applyViewState, setPagination, pageModule, aiMode]
  );

  const saveView = useCallback(
    async ({ name, color, columns }) => {
      if (!pageModule) return false;

      const trimmed = String(name || "").trim();
      if (!trimmed) {
        message.error(t.VIEW_NAME_REQUIRED);
        return false;
      }

      const view = buildViewPayload({
        pageModule,
        name: trimmed,
        color: color || "#1677ff",
        pagination,
        columns,
      });

      setSaving(true);
      try {
        const data = await postMehrPanel({ view });
        applyGeneralResponse(
          queryClient,
          data,
          (prev) => appendModuleView(prev, pageModule, view),
          lang
        );

        const cached = queryClient.getQueryData(["general", lang]);
        const nextViews = getModuleViews(
          cached && hasIndexViewsFeature(cached)
            ? cached
            : appendModuleView({ views: {} }, pageModule, view),
          pageModule
        );
        const created =
          [...nextViews].reverse().find((v) => v?.name === trimmed) ??
          nextViews[nextViews.length - 1] ??
          view;

        const idx = nextViews.indexOf(created);
        setActiveViewKey(viewKey(created, idx >= 0 ? idx : nextViews.length - 1));
        setViewColumns(
          Array.isArray(created.columns) && created.columns.length
            ? created.columns
            : view.columns?.length
              ? view.columns
              : null
        );

        message.success(t.VIEW_SAVED);
        return true;
      } catch (error) {
        const status = error?.response?.status;
        if (status === 404 || status === 405 || status === 501) {
          message.error(t.VIEW_SAVE_UNSUPPORTED);
        } else {
          message.error(
            error?.response?.data?.message || t.VIEW_SAVE_FAILED
          );
        }
        return false;
      } finally {
        setSaving(false);
      }
    },
    [pageModule, pagination, queryClient, t, lang]
  );

  const deleteView = useCallback(
    async (key) => {
      if (!pageModule || !key || key === DEFAULT_VIEW_KEY) return false;

      const index = moduleViews.findIndex((v, i) => viewKey(v, i) === key);
      const view = index >= 0 ? moduleViews[index] : null;
      if (!view) return false;

      setDeleting(true);
      try {
        const data = await postMehrPanel({
          delete_view: {
            module: pageModule,
            id: view.id ?? null,
            name: view.name ?? null,
            key: String(key),
          },
        });

        applyGeneralResponse(
          queryClient,
          data,
          (prev) => removeModuleView(prev, pageModule, key),
          lang
        );

        if (activeViewKey === key) {
          setActiveViewKey(DEFAULT_VIEW_KEY);
          setViewColumns(null);
          setPagination({
            ...defaultFilter,
            aiFilterKeys: [],
            aiQuery: "",
            aiMode: aiMode,
            key: pageModule,
          });
        }

        message.success(t.VIEW_DELETED);
        return true;
      } catch (error) {
        const status = error?.response?.status;
        if (status === 404 || status === 405 || status === 501) {
          message.error(t.VIEW_DELETE_UNSUPPORTED);
        } else {
          message.error(
            error?.response?.data?.message || t.VIEW_DELETE_FAILED
          );
        }
        return false;
      } finally {
        setDeleting(false);
      }
    },
    [
      pageModule,
      moduleViews,
      activeViewKey,
      setPagination,
      aiMode,
      queryClient,
      t,
      lang,
    ]
  );

  return {
    moduleViews,
    activeViewKey,
    defaultViewKey: DEFAULT_VIEW_KEY,
    viewColumns,
    savingView: saving,
    deletingView: deleting,
    selectView,
    saveView,
    deleteView,
  };
}
