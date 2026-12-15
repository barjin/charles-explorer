import { useMatches } from "@remix-run/react";
import { getFacultyColor } from "~/utils/colors";
import { IconWithBackground } from "../ItemDetail/ItemHeader";
import { CategoryIcons } from "~/utils/icons";
import { RightClick } from "~/assets/RightClick";
import { useTranslation } from "react-i18next";
import { capitalize } from "~/utils/lang";
import type { PersonNode } from "~/routes/$category/network";
import { Transition } from "@headlessui/react";

export function GraphTooltip({ 
  visible = true,
    data,
    position,
    corner = 'top-left',
    style = {},
} : { 
    data: PersonNode | null,
    style?: React.CSSProperties,
    position: [number, number],
    visible: boolean,
    corner: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right',
  }) {
    const matches = useMatches();  
    const { t } = useTranslation();
    const context = matches[2]?.id === 'routes/$category/index' ? 'search' : 'entity';

    const faculty = data?.faculties?.[0];

    const cornerOffsets = {
      'top-left': [0, 0],
      'top-right': [-384, 0],
      'bottom-left': [0, -144],
      'bottom-right': [-384, -144],
    }

    return (
      <Transition
        show={visible}
        enter="transition-opacity duration-200"
        enterFrom="opacity-0"
        enterTo="opacity-100"
        leave="transition-opacity duration-0"
        leaveFrom="opacity-0"
        leaveTo="opacity-0"
      >
        <div className={`w-96 flex flex-col absolute bg-gray-100 shadow-lg z-50`} style={
          {
            top: position[1] + cornerOffsets[corner][1],
            left: position[0] + cornerOffsets[corner][0],
            ...style,
          }
        }>
          <div className="flex flex-row bg-white shadow-md p-3">
            <div className="flex flex-col">
              <IconWithBackground background={getFacultyColor(faculty?.id)} icon={CategoryIcons['person']({})} className="text-white"  />
                <div className="flex-1"></div>
            </div>
              <div className="flex flex-col ml-3">
                <div className="text-lg font-semibold text-gray-900 text-ellipsis overflow-hidden whitespace-nowrap">{data?.PERSON_NAME}</div>
                <div className="text-sm text-gray-500">
                  {
                    faculty?.abbreviations?.[0]?.value ?
                      `${capitalize(t(data?.type))} ${t('at')} ${faculty?.abbreviations?.[0]?.value} ${t('CUNI')}` :
                      `${capitalize(t(data?.type))}`
                  }
                </div>
            </div>
          </div>
          {
              (context === 'entity' && data?.coauthorships > 0 &&
              <div className="flex flex-col p-4 pb-1 ml-5 items-end">        
                    <div className="mb-3">
                      <div className="text-xs text-right text-gray-500">
                        {CategoryIcons['publication']({className: 'inline'})} 
                        {data?.coauthorships} {t('common', { count: data?.coauthorships })} {t('publication', { count: data?.coauthorships })}
                      </div>
                    </div>
              </div>)
          }
          {
            data?.id !== 'other' &&
            <div className="text-xs text-gray-500 bg-white px-3 py-1 flex flex-row">
              <div className="flex flex-row items-center">
                <RightClick width="1em" height="1em" className="mr-1 -scale-x-100" />
                <span>
                  {t('show')}
                </span>
              </div>
              {
                context === 'entity' && (
                  <div className="flex flex-row items-center ml-4">
                    <RightClick width="1em" height="1em" className="mr-1" />
                    <span>
                      {t('addToFilter')}
                    </span>
                  </div>
                )
              }
            </div>

          }
        </div>
      </Transition>
    )
}
