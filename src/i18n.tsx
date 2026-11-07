import React from 'react';
export type Language = 'en'|'ja'|'zh';
type Pair = [string,string];
const words:Record<string,Pair> = {
 'Calibration complete. Ready to start your session.':['基準の設定が完了しました。セッションを始められます。','校准完成，可以开始会话了。'], 'Calibration complete. Tracking is ready.':['基準の設定が完了しました。追跡を再開できます。','校准完成，追踪已准备就绪。'],
 'Change language':['言語を変更','切换语言'], 'Allow other apps to cover this window':['他のウィンドウの背面に表示できるようにする','允许其他窗口遮挡此窗口'], 'Keep this window above other apps':['このウィンドウを常に最前面に表示','将此窗口保持在最前面'],
 'Starting RhythmGarden':['RhythmGarden を起動中','正在启动 RhythmGarden'], 'Starting…':['起動中…','正在启动…'],
 'Window controls; use arrow keys to move the window':['ウィンドウ操作。矢印キーで移動','窗口控制；使用方向键移动窗口'],
 'Drag the three bars to move the window':['三本線をドラッグしてウィンドウを移動','拖动三条横线以移动窗口'],
 'End session options':['セッション終了の選択肢','结束会话选项'], 'RhythmGarden home':['RhythmGarden ホーム','RhythmGarden 主页'],
 'Unpin window':['最前面表示を解除','取消窗口置顶'], 'Keep window on top':['ウィンドウを最前面に固定','窗口置顶'],
 'Minimize window':['最小化','最小化窗口'], 'Close window':['ウィンドウを閉じる','关闭窗口'], 'Language':['言語','语言'],
 'PROTOTYPE · LOCAL DEMO':['プロトタイプ · ローカルデモ','原型 · 本地演示'],
 'Make room':['自分のペースで、','为自己的节奏'], 'for your rhythm.':['過ごそう。','留一点空间。'],
 'A quiet companion for work, rest, and everything between.':['作業と休憩に寄り添う、小さな相棒。','陪伴工作与休息的小伙伴。'],
 'Create a garden':['庭をつくる','创建花园'], 'Join a garden':['庭に参加','加入花园'], 'Continue alone':['ひとりで続ける','独自继续'],
 'Flower & history: only you':['花と履歴は自分だけ','花朵与历史仅自己可见'], 'Pet status: shared only if you choose':['ペットの状態は選んだときだけ共有','宠物状态仅在选择分享时可见'],
 'A little place to share your rhythm.':['リズムを分かち合う小さな場所。','分享节奏的小空间。'], 'Garden name':['庭の名前','花园名称'],
 'Create garden':['庭をつくる','创建花园'], 'Enter a demo invitation.':['デモの招待を入力。','输入演示邀请。'], 'Invitation':['招待','邀请'],
 'Try garden-demo or expired':['garden-demo または expired','输入 garden-demo 或 expired'], 'Review invitation':['招待を確認','查看邀请'],
 'Demo invitation: garden-demo':['デモ招待：garden-demo','演示邀请：garden-demo'], "You're invited":['招待が届きました','你收到邀请'],
 'A sample invitation from Alex.':['Alex からのサンプル招待。','来自 Alex 的示例邀请。'], 'Sample member':['サンプルメンバー','示例成员'],
 'Alex · sample member':['Alex · サンプルメンバー','Alex · 示例成员'], 'Camera and sharing stay off until you choose otherwise.':['カメラと共有は自分で選ぶまでオフです。','相机和分享保持关闭，直到你主动开启。'],
 'Join this garden':['この庭に参加','加入这个花园'], 'Not now':['今はしない','暂不加入'], 'Invitation unavailable':['招待を利用できません','邀请不可用'],
 'This link may have expired or is incomplete.':['リンクの期限切れ、または不完全な可能性があります。','链接可能已过期或不完整。'],
 'Try another link':['別のリンクを試す','尝试其他链接'], 'Invite friends':['友達を招待','邀请朋友'], 'Copy':['コピー','复制'], 'Copied':['コピーしました','已复制'],
 'Sample invitation · no real invitations are sent':['サンプル招待 · 実際には送信されません','示例邀请 · 不会实际发送'],
 'See members':['メンバーを見る','查看成员'], 'Continue to session':['セッションへ進む','继续设置会话'], 'Garden members':['庭のメンバー','花园成员'],
 'You':['あなた','你'], 'Flower and history stay private':['花と履歴は非公開','花朵与历史仅自己可见'], 'Owner':['オーナー','创建者'], 'Set up session':['セッションを設定','设置会话'],
 'Your next session':['次のセッション','下一次会话'], 'Start fresh, at your own pace.':['自分のペースで、あたらしく。','按照自己的节奏重新开始。'],
 'New private flower':['新しい非公開の花','新的私密花朵'], 'Demo garden':['デモの庭','演示花园'], 'Just you':['ひとりで','仅自己'],
 'Camera':['カメラ','相机'], 'on':['オン','开启'], 'off':['オフ','关闭'], 'Start session':['セッション開始','开始会话'], 'Camera & calibration':['カメラと基準設定','相机与校准'],
 'Optional, and separate from sharing.':['任意の設定です。共有とは別に選べます。','可选设置，与分享独立。'], 'Camera off':['カメラオフ','相机已关闭'], 'Camera on':['カメラオン','相机已开启'],
 'Camera stays off during a break.':['休憩中はカメラがオフになります。','休息期间相机保持关闭。'], 'You can continue without a camera.':['カメラなしでも続けられます。','无需相机也可继续。'],
 'Resume camera?':['カメラを再開しますか？','重新开启相机？'],
 'Your camera was turned off during your break. Recalibrate to use it again, or continue with it off.':['休憩中にカメラをオフにしました。再び使うには基準を設定するか、オフのまま続けてください。','休息期间相机已关闭。你可以重新校准后使用，或保持关闭继续。'],
 'Recalibrate camera':['カメラの基準を再設定','重新校准相机'], 'Keep camera off':['カメラをオフのまま続ける','保持相机关闭'],
 'Camera is off. Tracking is paused.':['カメラはオフです。追跡は停止しています。','相机已关闭，追踪已暂停。'], 'Dismiss':['閉じる','关闭提示'],
 'Mirrored camera preview':['左右反転したカメラプレビュー','镜像相机预览'], 'Experimental tracker':['実験用トラッカー','实验性追踪器'],
 'Turn camera off':['カメラをオフ','关闭相机'], 'Enable camera':['カメラをオン','开启相机'], 'Loading tracker…':['トラッカーを読み込み中…','正在加载追踪器…'],
 'Calibrating…':['基準を設定中…','正在校准…'], 'Recalibrate':['基準を再設定','重新校准'], 'Set comfortable reference':['楽な姿勢を基準にする','设置舒适姿势为基准'],
 'Mirrored preview. Frames stay local. Head position only; turns may be misread.':['左右反転プレビュー。画像は端末内で処理します。頭の位置のみを検出し、顔の向きを誤認することがあります。','镜像预览，画面仅在本地处理。只追踪头部位置，转头可能导致误判。'],
 'Done':['完了','完成'], 'Camera or tracking unavailable. Check permission or continue without it.':['カメラまたは追跡を利用できません。権限を確認するか、使わずに続けてください。','相机或追踪不可用。请检查权限，或在不使用相机的情况下继续。'],
 'Camera disconnected.':['カメラが切断されました。','相机已断开。'], 'Camera released while the window was minimized.':['最小化中はカメラを解放しました。','窗口最小化时已释放相机。'],
 'Camera released while the window was hidden.':['ウィンドウが非表示のためカメラを解放しました。','窗口隐藏时已释放相机。'],
 'Could not calibrate. Make sure your face and both shoulders are in view, then try again.':['基準を設定できませんでした。顔と両肩が画面に入るようにして、もう一度お試しください。','校准失败。请确保面部和双肩都在画面内，然后重试。'],
 'Position the camera so your face and both shoulders are visible. Sit comfortably and hold still while setting your reference.':['顔と両肩が画面に入るようにカメラを調整してください。楽な姿勢で、基準の設定中は静止してください。','请调整相机，让面部和双肩都出现在画面内。以舒适的姿势坐好，校准时保持不动。'],
 'YOUR LITTLE COMPANION':['小さな相棒','你的小伙伴'], 'Working':['作業中','工作中'], 'Taking a break':['休憩中','休息中'], 'Open settings':['設定を開く','打开设置'],
 'Companion controls':['相棒の操作','伙伴控制'],
 'Companion garden. Focus to show controls; press Enter to use them; arrow keys move the window.':['相棒の庭。フォーカスすると操作を表示します。Enter キーで操作に移り、矢印キーでウィンドウを移動できます。','伙伴花园。聚焦后显示控制项，按 Enter 操作，使用方向键移动窗口。'],
 'Observations paused':['観察を一時停止中','观察已暂停'], 'ONLY YOU':['自分だけ','仅自己可见'], 'Open garden':['庭を開く','打开花园'], 'End session':['セッションを終了','结束会话'],
 'No observation yet':['まだ観測なし','尚无观测'], 'Live observation':['観測中','正在观测'], 'Last observation · frozen':['最後の観測 · 停止中','上次观测 · 已暂停'], 'Simulated flower':['デモの花','模拟花朵'], 'Private':['非公開','私密'],
 'Pet sharing on · demo':['ペットを共有中 · デモ','宠物状态分享中 · 演示'], 'Pet sharing hidden':['ペットは非公開','宠物状态未分享'],
 'YOUR SPACE':['あなたの場所','你的空间'], 'Your garden':['あなたの庭','你的花园'], 'Compact view':['コンパクト表示','收起窗口'], 'Your flower':['あなたの花','你的花'], 'PRIVATE':['非公開','私密'],
 'YOUR STATUS':['あなたの状態','你的状态'], 'Sharing on · demo':['共有オン · デモ','分享开启 · 演示'], 'Sharing hidden':['共有は非表示','分享已隐藏'],
 'Back to work':['作業に戻る','返回工作'], 'Take a break':['休憩する','休息一下'], 'FRIENDS · DEMO':['友達 · デモ','朋友 · 演示'],
 'Status unavailable':['状態を確認できません','状态不可用'], 'Simulate friend state':['友達の状態をデモで切り替え','模拟朋友状态'],
 'Hidden':['非表示','隐藏'], 'Stale':['更新なし','状态过期'], 'Disconnected':['切断','已断开'], 'PRIVATE FLOWER':['非公開の花','私密花朵'],
 'Timeline':['タイムライン','时间线'], 'Settings':['設定','设置'], 'Your controls':['あなたの設定','你的设置'], 'Choose what works for you.':['自分に合う設定を選べます。','选择适合自己的设置。'],
 'Camera observations':['姿勢の検出（カメラ）','相机姿态感知'], 'On · experimental':['オン · 試験中','开启 · 实验阶段'], 'Off':['オフ','关闭'], 'On':['オン','开启'],
 'Share pet status':['ペットの状態を共有','分享宠物状态'], 'On · simulated sharing':['オン · 共有のデモ','开启 · 模拟分享'], 'Hidden from friends':['友達には非表示','对朋友隐藏'],
 'Animation':['アニメーション','动画'], 'Respect device motion settings':['端末の「動きを減らす」設定に従います','遵循设备的“减少动态效果”设置'], 'Camera & recalibration':['カメラと基準の再設定','相机与重新校准'],
 'Demo controls':['デモ操作','演示控制'], 'Simulated sensing turns off the camera; paused during a break.':['デモを選ぶとカメラはオフになります。休憩中は停止します。','选择模拟会关闭相机；休息期间暂停。'],
 'Facilitator controls':['進行役向け設定','主持人设置'], 'Enable facilitator mode':['進行役モードを有効にする','启用主持人模式'], 'Demo settings are for a guided session.':['デモ設定は進行役向けです。','演示设置供主持人使用。'],
 'Flower direction':['花の向き','花朵方向'], 'Centered':['中央','居中'], 'Left':['左','左'], 'Right':['右','右'], 'Tracking unavailable':['追跡できません','无法追踪'],
 'Private history':['非公開の履歴','私密历史'], 'Delete history':['履歴を削除','删除历史'], 'Your timeline':['あなたのタイムライン','你的时间线'],
 'Only you · stored on this device':['自分だけ · この端末に保存','仅自己可见 · 保存在此设备'], 'No sessions yet.':['セッションはまだありません。','还没有会话。'],
 'Current session':['現在のセッション','当前会话'], 'Session started':['セッション開始','会话已开始'], 'Break · observations paused':['休憩 · 観察を一時停止','休息 · 观察已暂停'],
 'Start new session':['新しいセッションを始める','开始新会话'], 'Session ended':['セッション終了','会话已结束'],
 'End this session?':['セッションを終了しますか？','结束此会话？'], 'Your flower will be archived privately.':['花は非公開で保存されます。','你的花朵将私密归档。'],
 'End & archive':['終了して保存','结束并归档'], 'Keep session open':['セッションを続ける','继续会话'], 'Delete private history?':['非公開の履歴を削除しますか？','删除私密历史？'],
 'This removes archived sessions and the current timeline from this device.':['保存したセッションと現在のタイムラインをこの端末から削除します。','这将从此设备删除已归档会话和当前时间线。'], 'Cancel':['キャンセル','取消'],
 'Loading tracker':['トラッカーを読み込み中','正在加载追踪器'], 'Calibrating':['基準を設定中','正在校准'], 'Calibration needed':['基準を設定してください','请先校准'],
 'centered':['中央','居中'], 'left':['左','向左'], 'right':['右','向右'], 'unavailable':['追跡できません','无法追踪'],
};
function translateCore(text:string,lang:Language):string {
 if(lang==='en')return text;
 const index=lang==='ja'?0:1;
 if(words[text])return words[text][index];
 const dynamic=text.match(/^(Simulated|Experimental|Tracking|Head offset): (centered|left|right|unavailable)$/);
 if(dynamic){const label=dynamic[1]==='Simulated'?(lang==='ja'?'デモ':'模拟'):dynamic[1]==='Experimental'?(lang==='ja'?'測定（試験）':'实验追踪'):dynamic[1]==='Head offset'?(lang==='ja'?'頭の位置':'头部位置'):(lang==='ja'?'追跡':'追踪');return `${label}：${words[dynamic[2]][index]}`}
 const ended=text.match(/^Session ended · flower (centered|left|right|unavailable)$/);
 if(ended)return `${lang==='ja'?'終了時の花':'结束时的花朵'}：${words[ended[1]][index]}`;
 const archived=text.match(/^Archived session (\d+)$/);if(archived)return lang==='ja'?`保存済みセッション ${archived[1]}`:`已归档会话 ${archived[1]}`;
 return text;
}
export function translate(text:string,lang:Language):string {
 const match=text.match(/^(\s*)(.*?)(\s*)$/s);if(!match)return text;
 let core=match[2];const arrow=core.match(/^(.*?)(\s*[→↗↙])$/);const prefix=core.match(/^([✿●◉]\s*)(.*)$/);
 if(arrow)core=translateCore(arrow[1].trimEnd(),lang)+arrow[2];
 else if(prefix)core=prefix[1]+translateCore(prefix[2],lang);
 else core=translateCore(core,lang);
 return match[1]+core+match[3];
}
/** Translate static text and accessible labels, leaving control values and user data intact. */
export function localize(node:React.ReactNode,lang:Language,localizedComponents:React.ElementType[]):React.ReactNode {
 if(typeof node==='string')return translate(node,lang);
 if(!React.isValidElement<Record<string,unknown>>(node))return node;
 const props:Record<string,unknown>={};
 if(node.props['data-no-translate'])return node;
 for(const key of ['aria-label','title','placeholder','sub'])if(typeof node.props[key]==='string')props[key]=translate(node.props[key] as string,lang);
 if(localizedComponents.includes(node.type as React.ElementType))props.locale=lang;
 if(node.props.children!==undefined)props.children=React.Children.map(node.props.children as React.ReactNode,child=>localize(child,lang,localizedComponents));
 return React.cloneElement(node,props);
}
