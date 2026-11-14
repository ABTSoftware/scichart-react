import { useEffect, useRef, useState } from "react";
import {
    EHorizontalAnchorPoint,
    EVerticalAnchorPoint,
    FastLineRenderableSeries,
    HtmlCustomAnnotation,
    NumberRange,
    NumericAxis,
    SciChartSurface,
    XyDataSeries
} from "scichart";
import { SciChartReact, TResolvedReturnType } from "../../../../src";
import { SciChartReactAnnotation } from "./SciChartReactAnnotation";
import "./styles.css";

const ANNOTATION_ID = "point-label";
const POINT_COUNT = 100;

/** Points of the sine curve the annotation can be moved to */
const POINTS = [
    { name: "Peak", x: Math.PI / 2 },
    { name: "Zero crossing", x: Math.PI },
    { name: "Trough", x: (3 * Math.PI) / 2 }
];

const drawExample = async (rootElement: string | HTMLDivElement) => {
    const { sciChartSurface, wasmContext } = await SciChartSurface.create(rootElement);

    sciChartSurface.xAxes.add(new NumericAxis(wasmContext));
    sciChartSurface.yAxes.add(new NumericAxis(wasmContext, { growBy: new NumberRange(0.6, 0.3) }));

    const xValues: number[] = Array.from(
        { length: POINT_COUNT },
        (_, i): number => (i / (POINT_COUNT - 1)) * 2 * Math.PI
    );
    const yValues: number[] = xValues.map((x): number => Math.sin(x));

    sciChartSurface.renderableSeries.add(
        new FastLineRenderableSeries(wasmContext, {
            dataSeries: new XyDataSeries(wasmContext, { xValues, yValues, isSorted: true, containsNaN: false }),
            stroke: "#50C7E0",
            strokeThickness: 2
        })
    );

    // the chart creates the annotation; SciChartReactAnnotation renders React content into it
    const annotation = new HtmlCustomAnnotation({
        id: ANNOTATION_ID,
        x1: POINTS[0].x,
        y1: Math.sin(POINTS[0].x),
        horizontalAnchorPoint: EHorizontalAnchorPoint.Center,
        verticalAnchorPoint: EVerticalAnchorPoint.Top,
        yCoordShift: 8
    });

    sciChartSurface.annotations.add(annotation);

    // used by the React side to change the annotation
    const controls = {
        setHidden: (isHidden: boolean): void => {
            annotation.isHidden = isHidden;
        },
        setEditable: (isEditable: boolean): void => {
            annotation.isEditable = isEditable;
        },
        setHorizontalAnchorPoint: (anchorPoint: EHorizontalAnchorPoint): void => {
            annotation.horizontalAnchorPoint = anchorPoint;
        },
        moveTo: (x: number): void => {
            annotation.x1 = x;
            annotation.y1 = Math.sin(x);
        }
    };

    return { sciChartSurface, controls };
};

// the init result type, inferred from the init function
type TInitResult = TResolvedReturnType<typeof drawExample>;

/** React content of the annotation: props from the app state, plus its own state and effect */
function PointLabel(props: { name: string }): JSX.Element {
    const [seconds, setSeconds] = useState(0);

    useEffect((): (() => void) => {
        const timer = setInterval((): void => setSeconds(count => count + 1), 1000);

        return (): void => clearInterval(timer);
    }, []);

    return (
        <div className="annotation-label">
            <div className="annotation-label__title">{"<PointLabel />"} React component</div>
            <div>{props.name}</div>
            <div>Mounted {seconds} s ago</div>
        </div>
    );
}

export function App(): JSX.Element {
    const controlsRef = useRef<TInitResult["controls"]>();
    const [isHidden, setIsHidden] = useState(false);
    const [isEditable, setIsEditable] = useState(false);
    const [anchorPoint, setAnchorPoint] = useState(EHorizontalAnchorPoint.Center);
    const [pointIndex, setPointIndex] = useState(0);

    return (
        <div className="App">
            <div className="controls">
                <label>
                    <input
                        type="checkbox"
                        checked={isHidden}
                        onChange={(event): void => {
                            setIsHidden(event.target.checked);
                            controlsRef.current?.setHidden(event.target.checked);
                        }}
                    />
                    Hidden
                </label>
                <label>
                    <input
                        type="checkbox"
                        checked={isEditable}
                        onChange={(event): void => {
                            setIsEditable(event.target.checked);
                            controlsRef.current?.setEditable(event.target.checked);
                        }}
                    />
                    Draggable
                </label>
                <label>
                    Horizontal anchor{" "}
                    <select
                        value={anchorPoint}
                        onChange={(event): void => {
                            const value = event.target.value as EHorizontalAnchorPoint;

                            setAnchorPoint(value);
                            controlsRef.current?.setHorizontalAnchorPoint(value);
                        }}
                    >
                        {Object.values(EHorizontalAnchorPoint).map(value => (
                            <option key={value} value={value}>
                                {value}
                            </option>
                        ))}
                    </select>
                </label>
                <label>
                    Position{" "}
                    <select
                        value={pointIndex}
                        onChange={(event): void => {
                            const index = Number(event.target.value);

                            setPointIndex(index);
                            controlsRef.current?.moveTo(POINTS[index].x);
                        }}
                    >
                        {POINTS.map((point, index) => (
                            <option key={point.name} value={index}>
                                {point.name}
                            </option>
                        ))}
                    </select>
                </label>
            </div>
            <SciChartReact<SciChartSurface, TInitResult>
                initChart={drawExample}
                onInit={(initResult: TInitResult): void => {
                    controlsRef.current = initResult.controls;
                }}
                style={{ width: 800, height: 500 }}
            >
                <SciChartReactAnnotation annotationId={ANNOTATION_ID}>
                    <PointLabel name={POINTS[pointIndex].name} />
                </SciChartReactAnnotation>
            </SciChartReact>
        </div>
    );
}
