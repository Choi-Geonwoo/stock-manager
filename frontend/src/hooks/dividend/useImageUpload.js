/**
 * 배당 화면의 상태와 사용자 동작을 관리한다.
 */

import { useEffect, useRef, useState } from "react";

/** 배당 화면에 필요한 UI 또는 상태 기능을 제공한다. */
export function useImageUpload({ setFile, setPreview, fileName = "", open = true }) {
  const [selectedFileName, setSelectedFileName] = useState(fileName || "");
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    setSelectedFileName(fileName || "");
  }, [fileName, open]);

  /** 배당 기능의 select file 동작을 처리한다. */
  const selectFile = (file) => {
    if (!file || !file.type.startsWith("image/")) return;

    setSelectedFileName(file.name);
    setFile(file);
    setPreview(URL.createObjectURL(file));
  };

  const dragHandlers = {
    /** 배당 화면의 사용자 동작을 처리한다. */
    onDragEnter: (event) => {
      event.preventDefault();
      setIsDragging(true);
    },
    /** 배당 화면의 사용자 동작을 처리한다. */
    onDragOver: (event) => event.preventDefault(),
    /** 배당 화면의 사용자 동작을 처리한다. */
    onDragLeave: () => setIsDragging(false),
    /** 배당 화면의 사용자 동작을 처리한다. */
    onDrop: (event) => {
      event.preventDefault();
      setIsDragging(false);
      selectFile(event.dataTransfer.files?.[0]);
    },
  };

  return {
    fileInputRef,
    selectedFileName,
    isDragging,
    selectFile,
    dragHandlers,
  };
}