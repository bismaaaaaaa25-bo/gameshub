import React from 'react';
import type { GameEngineProps } from '../types/game';
import { BoardStrategyFamily } from './engines/BoardStrategyFamily';
import { CardChanceFamily } from './engines/CardChanceFamily';
import { ClassicRetroFamily } from './engines/ClassicRetroFamily';
import { FlightActionFamily } from './engines/FlightActionFamily';
import { GridPuzzleFamily } from './engines/GridPuzzleFamily';
import { LogicBrainFamily } from './engines/LogicBrainFamily';
import { MathLogicFamily } from './engines/MathLogicFamily';
import { MemorySequenceFamily } from './engines/MemorySequenceFamily';
import { PaddleFamily } from './engines/PaddleFamily';
import { PhysicsArcadeFamily } from './engines/PhysicsArcadeFamily';
import { ReflexTargetFamily } from './engines/ReflexTargetFamily';
import { RhythmCreativeFamily } from './engines/RhythmCreativeFamily';
import { SnakeFamily } from './engines/SnakeFamily';
import { WordTriviaFamily } from './engines/WordTriviaFamily';

export const GameRenderer: React.FC<GameEngineProps> = (props) => {
  switch (props.game.engine) {
    case 'snake':
      return <SnakeFamily {...props} />;
    case 'paddle':
      return <PaddleFamily {...props} />;
    case 'flight':
      return <FlightActionFamily {...props} />;
    case 'reflex':
      return <ReflexTargetFamily {...props} />;
    case 'grid_puzzle':
      return <GridPuzzleFamily {...props} />;
    case 'board':
      return <BoardStrategyFamily {...props} />;
    case 'memory':
      return <MemorySequenceFamily {...props} />;
    case 'word':
      return <WordTriviaFamily {...props} />;
    case 'math':
      return <MathLogicFamily {...props} />;
    case 'cards':
      return <CardChanceFamily {...props} />;
    case 'physics':
      return <PhysicsArcadeFamily {...props} />;
    case 'brain':
      return <LogicBrainFamily {...props} />;
    case 'rhythm':
      return <RhythmCreativeFamily {...props} />;
    case 'retro':
      return <ClassicRetroFamily {...props} />;
    default:
      return null;
  }
};
