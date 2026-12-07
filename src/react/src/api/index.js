import axios from "../lib/axios";
import { getColsNormalize } from "../lib/utils";

export const postLogout = async () => {
  const { data } = await axios.post(`/logout`);
  return data;
};

export const postLogin = async (body) => {
  const { data } = await axios.post(`/login`, body);
  return data;
};

export const postForgotPassword = async (body) => {
  const { data } = await axios.post(`/forgot-password`, body);
  return data;
};

export const postResetPassword = async (body) => {
  const { data } = await axios.post(`/reset-password`, body);
  return data;
};

export const getSidebar = async () => {
  const { data } = await axios.get(`/sidebar`);
  return data;
};

export const getGeneral = async () => {
  const { data } = await axios.get(`/mehr-panel`);
  return data;
};

/** Persist panel shell payload (e.g. saved index views). Host implements POST /mehr-panel. */
export const postMehrPanel = async (body) => {
  const { data } = await axios.post(`/mehr-panel`, body);
  return data;
};

/** Persist panel UI language on the host (e.g. `user_settings.panel_lang`). */
export const putPanelLang = async (lang) => {
  const { data } = await axios.put(`/user-settings`, { panel_lang: lang });
  return data;
};

export const getRows = async (module, props) => {
  const { data } = await axios.get(`${module}/data`, {
    params: {
      page: props.current,
      result: props.pageSize,
      filters: props.filters,
      search: props.search,
      sorter: props.sorter,
    },
  });
  return await data;
};

export const getDetailFields = async (module, id) => {
  const { data } = await axios.get(`${module}/${id}`);
  return await data;
};

export const getFields = async (module, id, type) => {
  if (type === "detail") {
    const { data } = await axios.get(`${module}/${id}`);
    return await data;
  } else if (id) {
    const { data } = await axios.get(`${module}/${id}/edit`);
    return await data;
  } else {
    const { data } = await axios.get(`${module}/create`);
    return await data;
  }
};

export const getCreateOrEditFields = async (module, id = null) => {
  if (id) {
    const { data } = await axios.get(`${module}/${id}/edit`);
    return await data;
  } else {
    const { data } = await axios.get(`${module}/create`);
    return await data;
  }
};

export const postCreate = async (module, body) => {
  const { data } = await axios.post(`${module}`, body);
  return await data;
};

export const postEdit = async (module, id, body) => {
  const { data } = await axios.put(`${module}/${id}`, body);
  return await data;
};

export const postInlineEdit = async (module, id, body) => {
  const { data } = await axios.put(`${module}/${id}/inlineEdit`, body);
  return await data;
};

export const postEditOrCreate = async (module, id, body, requestBy) => {
  if (id) {
    if (requestBy === "inlineEdit") {
      const { data } = await axios.put(`${module}/${id}/inlineEdit`, body);
      return await data;
    }
    const { data } = await axios.put(`${module}/${id}`, body);
    return await data;
  } else {
    const { data } = await axios.post(`${module}`, body);
    return await data;
  }
};

export const getSelect = async (dataUrl, q) => {
  const { data } = await axios.get(dataUrl, {
    params: {
      locale: "all",
      search: q,
    },
  });
  return data;
};

export const getSelectValue = async (dataUrl, id) => {
  const { data } = await axios.get(dataUrl, {
    params: {
      id: id,
    },
  });
  return await data;
};

export const uploadImage = async (url, file) => {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await axios.post(url, formData);

  return await data;
};

export const getCols = async (pageModule, filter) => {
  const res = await axios({
    method: "get",
    url: `${pageModule}`,
  });

  return getColsNormalize(res.data, filter, pageModule);
};

export const getData = async (pageModule, { key, ...params }) => {
  const res = await axios.get(`${pageModule}/data`, {
    params: {
      page: params.current,
      result: params.pageSize,
      filters: params.filters,
      search: params.search,
      sorter: params.sorter,
    },
  });
  return res.data;
};

export const deleteRow = async ({ pageModule, id }) => {
  const res = await axios({
    method: "delete",
    url: `${pageModule}/${id}`,
  });

  return res.data;
};

/** Register Web Push subscription for the logged-in admin (host must implement route). */
export const postAddPushToken = async (params) => {
  const res = await axios({
    method: "post",
    url: "/notification/addToken/",
    data: {
      ...params,
    },
  });

  return res.data;
};

/** @deprecated Use postAddPushToken — kept for host overrides that still import the old name. */
export const postAddFcmToken = postAddPushToken;
