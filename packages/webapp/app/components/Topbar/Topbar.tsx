import Twemoji from 'react-twemoji';
import { Link, useLocation } from '@remix-run/react';
import { useTranslation } from 'react-i18next';

import logo_horizontal from '~/assets/logo_horizontal.svg';
import { useModal } from '~/utils/providers/ModalContext';

/**
 * Renders the "tabs" with the project logo, the info button and the language switcher 
 */
export default function Topbar() {

    const { search } = useLocation();
    const { i18n } = useTranslation();
    const lang = i18n.language as 'cs'|'en';

    const { openModal } = useModal();

    const queryParams = new URLSearchParams(search);

    return (
        <div className="flex-row items-center justify-between flex">
            <div className="flex flex-row items-center w-full h-full">
            <div 
                className="text-slate-400 bg-white px-2 py-2 text-sm rounded-md rounded-b-none shadow-md box-border w-5/12 h-full cursor-pointer" 
                onClick={() => openModal('info')}
            >
                <img src={logo_horizontal} alt="Charles Explorer logo" />
            </div>
            <span className="flex-1"></span>
            <button
                onClick={() => openModal('info')}
                className="text-slate-400 bg-white px-2 text-xl rounded-md rounded-b-none shadow-md hover:text-slate-500 p-2 h-full flex flex-col justify-center items-center" 
                >
                {
                <Twemoji options={{ className: 'twemoji' }}>
                    ℹ️
                </Twemoji>
                }
            </button>
            <Link
                to={{ search: (() => {
                queryParams.set('lang', lang === "cs" ? "en" : "cs");
                return queryParams.toString();
                })() }}
                className="text-slate-400 bg-white px-2 text-xl rounded-md rounded-b-none shadow-md hover:text-slate-500 p-2 h-full flex flex-col justify-center items-center" 
                >
                {
                <Twemoji options={{ className: 'twemoji' }}>
                    { lang === "cs" ? '🇨🇿' : '🇬🇧' }
                </Twemoji>
                }
            </Link>
            </div>
        </div>
    );
}