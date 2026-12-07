import React, { useEffect, useState } from "react";
import { ColorPicker, Form, Input, Modal } from "antd";
import { useLanguage } from "../context/LanguageContext";

const DEFAULT_COLOR = "#1677ff";

function toHex(color) {
  if (!color) return DEFAULT_COLOR;
  if (typeof color === "string") return color;
  if (typeof color.toHexString === "function") return color.toHexString();
  return DEFAULT_COLOR;
}

/**
 * Name + color dialog before POSTing a saved index view to /mehr-panel.
 */
function SaveIndexViewModal({ open, onCancel, onSave, loading }) {
  const { t } = useLanguage();
  const [form] = Form.useForm();
  const [color, setColor] = useState(DEFAULT_COLOR);

  useEffect(() => {
    if (open) {
      form.setFieldsValue({ name: "" });
      setColor(DEFAULT_COLOR);
    }
  }, [open, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      const ok = await onSave({
        name: values.name,
        color,
      });
      if (ok) {
        form.resetFields();
      }
    } catch {
      // validation errors stay in the form
    }
  };

  return (
    <Modal
      open={open}
      title={t.SAVE_VIEW}
      onCancel={onCancel}
      onOk={handleOk}
      confirmLoading={loading}
      okText={t.SAVE_VIEW}
      cancelText={t.CANCEL}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" requiredMark={false}>
        <Form.Item
          name="name"
          label={t.VIEW_NAME}
          rules={[{ required: true, message: t.VIEW_NAME_REQUIRED }]}
        >
          <Input placeholder={t.VIEW_NAME_PLACEHOLDER} maxLength={80} />
        </Form.Item>
        <Form.Item label={t.VIEW_COLOR}>
          <ColorPicker
            value={color}
            onChange={(value) => setColor(toHex(value))}
            showText
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}

export default SaveIndexViewModal;
