import React from 'react';
import {fitCanvas,renderCar} from '../scenes/car.js';
export default class CarCanvas extends React.Component{
 constructor(p){super(p);this.ref={current:null};this.draw=this.draw.bind(this)}
 componentDidMount(){this.draw();if(window.ResizeObserver){this.observer=new ResizeObserver(this.draw);this.observer.observe(this.ref.current)}else window.addEventListener('resize',this.draw)}
 componentDidUpdate(){this.draw()}
 componentWillUnmount(){this.observer?.disconnect();window.removeEventListener('resize',this.draw)}
 draw(){if(!this.ref.current)return;fitCanvas(this.ref.current);renderCar(this.ref.current,this.props)}
 render(){return <canvas ref={el=>{this.ref.current=el}} className={'car-canvas '+(this.props.className||'')} role="img" aria-label={this.props.alt} />}
}
