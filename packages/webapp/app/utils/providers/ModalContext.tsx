import React, { createContext, useCallback, useContext } from "react";
import { Modal, type modalTypes } from "~/components/Modal/Modal";

export type ModalContextType = {
  modalType: keyof typeof modalTypes;
  isOpen: boolean;
  openModal: (modalType: keyof typeof modalTypes) => void;
  closeModal: () => void;
};

const ModalContext = createContext<ModalContextType>({
  modalType: "info",
  isOpen: false,
  openModal: () => { throw new Error("openModal is not implemented") },
  closeModal: () => { throw new Error("closeModal is not implemented") },
  
});

/**
 * A hook to access the modal state and functions.
 * This is used to open and close modals in the app and to read the modal data in the Modal component.
 * @returns 
 */
export const useModal = () => useContext(ModalContext);

interface ModalProviderProps {
  modalTypeState: [keyof typeof modalTypes, React.Dispatch<React.SetStateAction<keyof typeof modalTypes>>];
  isOpenState: [boolean, React.Dispatch<React.SetStateAction<boolean>>];
  children: React.ReactNode;
}

/**
 * Language context provider.
 */
export const ModalProvider = ({
  isOpenState,
  modalTypeState,
  children
}: ModalProviderProps) => {
  const [modalType, setModalType] = modalTypeState;
  const [isOpen, setIsOpen] = isOpenState;

  const openModal = useCallback((modalType: keyof typeof modalTypes) => {
    setModalType(modalType);
    setIsOpen(true);
  }, [setModalType, setIsOpen]);

  const closeModal = useCallback(() => {
    setIsOpen(false);
  }, [setIsOpen]);

  return (
    <ModalContext.Provider value={{ modalType, isOpen, openModal, closeModal }}>
      <Modal />
      {children}
    </ModalContext.Provider>
  );
};