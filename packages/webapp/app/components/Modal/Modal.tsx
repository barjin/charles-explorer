import { Dialog, RadioGroup } from '@headlessui/react'
import logo from '~/assets/logo_horizontal.svg';
import { useTranslation } from 'react-i18next';
import { useModal } from '~/utils/providers/ModalContext';
import { useState } from 'react';
import { FiDownload } from 'react-icons/fi';
import { Location, useLocation } from '@remix-run/react';

function InfoModal() {
  const { t } = useTranslation();
  return (
    <>
    <div className="fixed inset-0 bg-black/30" aria-hidden="true" />

<div className="fixed inset-0 flex w-screen items-center justify-center p-4">
  <Dialog.Panel className="mx-auto max-w-xl rounded bg-white p-4 ">
    <img src={logo} className="w-80 mx-auto" alt="logo" />

    <Dialog.Description className="text-justify text-gray-500 mt-4">
      <h3 className="text-sm font-bold">
        {t('modal.descriptionHeading')}
      </h3>
      <p className='text-sm'>
        {t('modal.description')}
      </p>
      {/* <p className='mt-2 text-sm'>
        {t('modal.versionTag')}
      </p> */}
      <h3 className="text-sm font-bold mt-4">
        {t('modal.authors')}
      </h3>
      <ul className='text-sm decoration-none px-2'>
        <li>
          <a href="https://jindrich.bar" target="_blank" rel="noreferrer" className='text-slate-700'>
            Jindřich Bär
          </a>
          &nbsp;-&nbsp;
          <span>
            {t('modal.development')}
          </span>
        </li>
        <li>
          <a href="https://www.mff.cuni.cz/cs/fakulta/organizacni-struktura/lide?hdl=2978" target="_blank" rel="noreferrer" className='text-slate-700'>
            Tomáš Skopal
          </a>
          &nbsp;-&nbsp;
          <span>
            {t('modal.teamleader')}
          </span>
        </li>
        <li>
          <a href="https://is.cuni.cz/webapps/whois2/osoba/1658067419202376/?lang=cs" target="_blank" rel="noreferrer" className='text-slate-700'>
            Petr Mikeš
          </a>
          &nbsp;-&nbsp;
          <span>
            {t('modal.dataIntegration')}
          </span>
        </li>
      </ul>
      <h3 className="text-sm font-bold mt-4">
        {t('modal.inCollaborationWith')}
      </h3>
      <ul className='text-sm decoration-none px-2'>
        <li>
          <a href="https://www.mff.cuni.cz/cs/fakulta/organizacni-struktura/lide?hdl=1537" target="_blank" rel="noreferrer" className='text-slate-700'>
            Barbora Vidová-Hladká (MFF UK)
          </a>
        </li>
        <li>
          ...{t('modal.inCollaborationWithOther')}
        </li>
      </ul>
      <p
        className="text-sm mt-4 text-center border-t border-t-slate-600 py-2 my-2"
      >
        {t('modal.contact')}
        <a href="mailto:explorer@jindrich.bar" className='text-slate-700'>
          explorer@jindrich.bar
        </a>.
      </p>
    </Dialog.Description>
  </Dialog.Panel>
</div>
    </>
  )
}

function BetaModal() {
  const { t } = useTranslation();
  return (
    <>
    <div className="fixed inset-0 bg-black/30" aria-hidden="true" />

<div className="fixed inset-0 flex w-screen items-center justify-center p-4">
  <Dialog.Panel className="mx-auto max-w-xl rounded bg-white p-4 ">
    <img src={logo} className="w-80 mx-auto" alt="logo" />

    <Dialog.Description className="text-justify text-gray-500 mt-4">
      <h3 className="text-sm font-bold">
        {t('modal.betaVersion')}
      </h3>
      <p className='text-sm'>
        {t('modal.betaDescription')}
      </p>
      <h3 className='mt-2 text-sm font-bold'>
        {t('modal.currentBetaFeatures')}:
      </h3>
      <ul className="ml-2">
        <li className="text-sm">
          <span className="font-bold">Network view</span> - visualize relationships between people based on their publications.
        </li>
      </ul>
    </Dialog.Description>
  </Dialog.Panel>
</div>
    </>
  )
}

function ExportFormatButton({ value, text, className }: { value: 'json' | 'csv' | 'xml', text: string, className?: string }) {
  return (
    <RadioGroup.Option value={value} className={`flex-1 ${className ?? ''}`}>
      {({ checked }) => (
        <div className={`cursor-pointer w-full h-full text-center py-2 ${checked ? 'bg-blue-500 text-white shadow-inner' : ''}`}>{text}</div>
      )}
    </RadioGroup.Option>
  )
}

type ExportFormat = 'json' | 'csv' | 'xml';

function ExportFormatPicker({ exportFormatState }: { exportFormatState: [ExportFormat, React.Dispatch<React.SetStateAction<ExportFormat>>] }) {
  const [exportFormat, setExportFormat] = exportFormatState;
  const { t } = useTranslation();

  return (
    <RadioGroup value={exportFormat} onChange={setExportFormat} className='w-full mt-2'>
      <RadioGroup.Label className='text-sm text-gray-500'>{t('export.exportFormat')}</RadioGroup.Label>
      <div className="w-full flex flex-row border rounded-md shadow-sm overflow-hidden">
        <ExportFormatButton value='json' text='JSON' className='border-r' />
        <ExportFormatButton value='csv' text='CSV' className='border-r' />
        {/* <ExportFormatButton value='xml' text='XML' /> */}
      </div>
    </RadioGroup>
  )
}

function buildExportUrl(currentLocation: Location, exportFormat: ExportFormat) {
  const url = new URL(currentLocation.pathname, 'https://explorer.phonydomain');

  for (const [key, value] of new URLSearchParams(currentLocation.search).entries()) {
    url.searchParams.set(key, value);
  }
  url.searchParams.set('format', exportFormat);
  return `${url.pathname}/export${url.search}`;
}

function ExportModal() {
  const exportFormatState = useState<ExportFormat>('json');
  const [filename] = useState(`charles-explorer-${Date.now()}`);

  const { t } = useTranslation();

  const targetUrl = buildExportUrl(useLocation(), exportFormatState[0]);

  return (
    <>
    <div className="fixed inset-0 bg-black/30" aria-hidden="true" />
      <div className="fixed inset-0 flex w-screen items-center justify-center p-4">
        <Dialog.Panel className="mx-auto max-w-xl rounded bg-white p-4 ">
            <Dialog.Title className="text-lg font-bold text-left text-gray-700">
              {t('export.exportTitle')}
            </Dialog.Title>
            <Dialog.Description className="text-justify text-gray-600 mt-4">
            <p className='text-sm'>
              {t('export.exportDescription')}
            </p>
            <p className='text-sm mt-2'>
              {t('export.exportEncoding')}
            </p>
            </Dialog.Description>
            <ExportFormatPicker exportFormatState={exportFormatState} />
            <a 
              href={targetUrl}
              target="_blank" 
              rel="noopener noreferrer"
            >
              <button
                className='bg-blue-500 text-white w-full py-2 mt-4 rounded-md px-4'
                >
                <FiDownload className='inline mr-2' />{t('export.exportAs')} {filename}.{exportFormatState[0]}
              </button>
            </a>
        </Dialog.Panel>
      </div>
    </>
  )
}

export const modalTypes = {
  'info': InfoModal,
  'beta': BetaModal,
  'export': ExportModal,
} as const;

/**
 * Renders a modal with information about the project
 */
export function Modal() {
  const { closeModal, modalType, isOpen } = useModal();

  return (
    <Dialog
      open={isOpen}
      onClose={() => closeModal()}
      className="relative z-50"
    >
      {
        modalType==='info' ? <InfoModal /> :
        modalType==='beta' ? <BetaModal /> :
        modalType==='export' ? <ExportModal /> : null
      }
    </Dialog>
  )
}