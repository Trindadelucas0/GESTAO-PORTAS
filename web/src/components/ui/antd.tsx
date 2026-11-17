"use client";

/**
 * Fronteira client → server para o Ant Design.
 *
 * O build CJS do antd coloca "use strict" antes de "use client", então o Next
 * não reconhece o pacote como client boundary e páginas server quebram com
 * `createContext is not a function`. Este módulo é o ponto único de import
 * de componentes antd dentro de páginas server.
 */
import { Typography } from "antd";

export {
  Button,
  Card,
  Col,
  Descriptions,
  Divider,
  Empty,
  Flex,
  Input,
  Row,
  Space,
  Tag,
} from "antd";

export const Text = Typography.Text;
export const Title = Typography.Title;
export const Paragraph = Typography.Paragraph;

export {
  DownloadOutlined,
  LeftOutlined,
  PlusOutlined,
  RightOutlined,
  SearchOutlined,
} from "@ant-design/icons";
