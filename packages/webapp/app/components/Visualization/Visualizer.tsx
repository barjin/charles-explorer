import { BiNetworkChart } from "react-icons/bi";
import { MdCloudQueue } from "react-icons/md";
import { TbChartDonut } from "react-icons/tb";
import { Tooltip } from "react-tooltip";
import { useParams, useSearchParams } from "@remix-run/react"
import { useTranslation } from "react-i18next";

import { SunburstView } from "~/components/Visualization/Sunburst";
import { WordCloud } from "~/components/Visualization/WordCloud";
import { NetworkView } from "~/components/Visualization/NetworkView"

import csLogo from '~/assets/uk-logo-horizontal-cs.png'
import enLogo from '~/assets/uk-logo-horizontal-en.png'
import matfyzLogo from '~/assets/matfyz.png'

export const viewTypes = [
    { name: 'cloud', icon: MdCloudQueue, component: WordCloud, tooltipLocalizationKey: 'views.wordcloud' },
    { name: 'network', icon: BiNetworkChart, component: NetworkView, tooltipLocalizationKey: 'views.network' },
    { name: 'sunburst', icon: TbChartDonut, component: SunburstView, tooltipLocalizationKey: 'views.sunburst' },
    // { name: 'chord', icon: TbChartArcs, component: ChordChart, tooltipLocalizationKey: 'views.chord' },
  ] as const;
  
function ViewmodeSwitch() {
    const [searchParams, setSearchParams] = useSearchParams();
    const { category, id } = useParams();
    const { t } = useTranslation();
    const view: (typeof viewTypes)[number]['name'] = searchParams.get('view') as any ?? 'network';

    if(category !== 'person') return null;
  
    return (
          <div className="absolute top-1/3 hidden xl:block z-50">
            {
              viewTypes
              .filter(x => x.name !== 'cloud')
              .map((v, i, a) => (
                v.name === 'sunburst' && !id ? null :
                <div 
                  key={v.name}
                  onClick={() => {
                    setSearchParams((prev) => {
                        const next = new URLSearchParams(prev);
                        next.set('view', v.name);
                        return next;
                    });
                  }}
                  data-tooltip-id="mode-switch-tooltip" data-tooltip-content={t(v.tooltipLocalizationKey)}
                  className={`w-8 h-9 p-1 ${i == 0 ? 'rounded-tr-md' : ''} ${i === a.length - 1 ? 'rounded-br-md': ''} shadow-md cursor-pointer flex items-center justify-center ${v.name === view ? 'bg-slate-100' : 'bg-white'}`}>
                  {typeof v.icon === 'function' ? v.icon({size: 30, color: v.name === view ? '#1F2937' : '#9CA3AF'}) : v.icon}
                </div>
              ))
            }
            <Tooltip id="mode-switch-tooltip" place="right-end"/>
          </div>
    )
}

function FacultyLogos() {
    const { i18n } = useTranslation();

    return (
      <div 
        className={`
          absolute 
          right-0 
          bottom-0 
          px-4
          pb-4
          py-2
          flex flex-row justify-center items-center 
          bg-slate-100
          rounded-3xl`
        }
        style={{
          boxShadow: '0px 0px 10px 10px rgb(241 245 249)'
        }}>
        <a href="https://cuni.cz/" target="_blank" rel="noopener">
          <img src={i18n.language === 'cs' ? csLogo : enLogo} alt="UK logo" className="h-16"/>
        </a>
        <a href={`https://www.mff.cuni.cz/${i18n.language ?? 'en'}`} target="_blank" rel="noopener">
          <img src={matfyzLogo} alt="MFF logo" className="h-16"/>
        </a>
      </div>
    )
}

export function Visualizer({ type, data, context }) {
  const { category } = useParams();
  const personDetailView = category === 'person' && context === 'entity';
  

  return (
      <div className="w-full h-full relative">
          {
            personDetailView &&
            <div className="absolute h-full -left-4">
                <ViewmodeSwitch />
            </div>
          }
          {
            (personDetailView && (
              (type === 'sunburst' && <SunburstView  {...{data, context}} />) ||
              <NetworkView {...{data, context}} />
            )) || 
            <WordCloud {...{data, context}}/>
          }
          <FacultyLogos />
      </div>
  )
}